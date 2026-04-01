import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { generateAIFeedback, generateCollectiveAIFeedback, generateSessionCollectiveFeedback, analyzeScreenshot, analyzeMultipleScreenshots } from "./openai";
import { createHash } from "crypto";
import fs from "fs";
import path from "path";
import bcrypt from "bcryptjs";
import { z } from "zod";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {

  app.use('/api', (req, res, next) => {
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.header('Access-Control-Allow-Headers', 'Content-Type');
    if (req.method === 'OPTIONS') {
      return res.sendStatus(200);
    }
    next();
  });

  const registerSchema = z.object({
    email: z.string().email(),
    name: z.string().min(1),
    password: z.string().min(8),
  });

  const loginSchema = z.object({
    email: z.string().email(),
    password: z.string().min(1),
  });

  app.post('/api/auth/register', async (req, res) => {
    const result = registerSchema.safeParse(req.body);
    if (!result.success) {
      return res.status(400).json({ message: result.error.errors[0].message });
    }
    const { email, name, password } = result.data;
    const existing = await storage.getUserByEmail(email);
    if (existing) {
      return res.status(409).json({ message: "An account with this email already exists." });
    }
    const passwordHash = await bcrypt.hash(password, 12);
    const user = await storage.createUser(email, name, passwordHash);
    req.session.userId = user.id;
    return res.status(201).json({ id: user.id, email: user.email, name: user.name });
  });

  app.post('/api/auth/login', async (req, res) => {
    const result = loginSchema.safeParse(req.body);
    if (!result.success) {
      return res.status(400).json({ message: result.error.errors[0].message });
    }
    const { email, password } = result.data;
    const user = await storage.getUserByEmail(email);
    if (!user) {
      return res.status(401).json({ message: "Invalid email or password." });
    }
    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      return res.status(401).json({ message: "Invalid email or password." });
    }
    req.session.userId = user.id;
    return res.json({ id: user.id, email: user.email, name: user.name });
  });

  app.post('/api/auth/logout', (req, res) => {
    req.session.destroy(() => {
      res.clearCookie('connect.sid');
      res.json({ success: true });
    });
  });

  app.get('/api/auth/me', async (req, res) => {
    if (!req.session.userId) {
      return res.status(401).json({ message: "Not authenticated" });
    }
    const user = await storage.getUserById(req.session.userId);
    if (!user) {
      return res.status(401).json({ message: "Not authenticated" });
    }
    return res.json({ id: user.id, email: user.email, name: user.name });
  });

  app.get('/api/bookmarklet.js', (req, res) => {
    const protocol = req.headers['x-forwarded-proto'] || req.protocol;
    const host = req.headers['x-forwarded-host'] || req.headers.host;
    const apiBase = `${protocol}://${host}`;

    const candidates = [
      path.resolve(process.cwd(), 'client', 'public', 'reviewai-inject.js'),
      path.resolve(process.cwd(), 'dist', 'public', 'reviewai-inject.js'),
    ];

    let script = '';
    for (const p of candidates) {
      try {
        script = fs.readFileSync(p, 'utf-8');
        break;
      } catch {}
    }

    if (!script) {
      return res.status(404).json({ message: 'Inject script not found' });
    }

    script = script.replace('__API_BASE__', apiBase);
    res.type('application/javascript');
    res.send(script);
  });

  app.post('/api/analyze-screenshot', async (req, res) => {
    try {
      const { image } = req.body;
      if (!image || typeof image !== 'string') {
        return res.status(400).json({ message: 'Missing image data' });
      }
      const base64Data = image.replace(/^data:image\/\w+;base64,/, '');
      const result = await analyzeScreenshot(base64Data);
      res.json(result);
    } catch (error) {
      console.error("Screenshot analysis error:", error);
      res.status(500).json({ message: "Failed to analyze screenshot" });
    }
  });

  app.post('/api/analyze-screenshots', async (req, res) => {
    try {
      const { images } = req.body;
      if (!images || !Array.isArray(images) || images.length === 0) {
        return res.status(400).json({ message: 'Missing images array' });
      }
      const base64Images = images.map((img: string) => img.replace(/^data:image\/\w+;base64,/, ''));
      const result = await analyzeMultipleScreenshots(base64Images);
      res.json(result);
    } catch (error) {
      console.error("Multi-screenshot analysis error:", error);
      res.status(500).json({ message: "Failed to analyze screenshots" });
    }
  });

  app.post('/api/session-collective-feedback', async (req, res) => {
    try {
      const { questions } = req.body;
      if (!questions || !Array.isArray(questions) || questions.length === 0) {
        return res.status(400).json({ message: 'Missing questions array' });
      }
      if (questions.length > 50) {
        return res.status(400).json({ message: 'Too many questions (max 50)' });
      }
      const validQuestions = questions
        .filter(
          (q: any) => q.question && typeof q.question === 'string' && (q.sentiment === 'positive' || q.sentiment === 'negative' || q.sentiment === 'average')
        )
        .map((q: any) => ({
          question: String(q.question).slice(0, 500),
          sentiment: q.sentiment as "positive" | "negative" | "average",
        }));
      if (validQuestions.length === 0) {
        return res.status(400).json({ message: 'No valid questions with sentiments provided' });
      }
      const feedback = await generateSessionCollectiveFeedback(validQuestions);
      res.json({ feedback });
    } catch (error) {
      console.error("Session collective feedback error:", error);
      res.status(500).json({ message: "Failed to generate session collective feedback" });
    }
  });

  app.post(api.feedback.generate.path, async (req, res) => {
    try {
      const { question, sentiment } = api.feedback.generate.input.parse(req.body);
      
      const questionHash = createHash('sha256').update(question).digest('hex');
      const previousHistory = await storage.getFeedbackByHash(questionHash, 5);
      const previousFeedbackTexts = previousHistory.map(h => h.feedback);

      const feedbackText = await generateAIFeedback(question, sentiment, previousFeedbackTexts);

      await storage.createFeedback({
        question,
        questionHash,
        sentiment,
        feedback: feedbackText,
      });

      res.json({ feedback: feedbackText });
    } catch (error) {
      console.error("Error generating feedback:", error);
      res.status(500).json({ message: "Failed to generate feedback" });
    }
  });

  app.post(api.feedback.collective.path, async (req, res) => {
    try {
      const { limit, sentiment } = api.feedback.collective.input.parse(req.body);
      const history = await storage.getFeedbackHistory();
      const recentHistory = history.slice(0, limit);

      if (recentHistory.length === 0) {
        return res.status(400).json({ message: "No feedback history available to summarize." });
      }

      const previousSummaries = await storage.getRecentCollectiveSummaries(10);
      const previousSummaryTexts = previousSummaries.map(s => s.summary);

      const collectiveFeedback = await generateCollectiveAIFeedback(recentHistory, previousSummaryTexts, sentiment);

      await storage.createCollectiveSummary(collectiveFeedback);

      res.json({ feedback: collectiveFeedback });
    } catch (error) {
      console.error("Error generating collective feedback:", error);
      res.status(500).json({ message: "Failed to generate collective feedback" });
    }
  });

  app.get(api.feedback.history.path, async (req, res) => {
    try {
      const history = await storage.getFeedbackHistory();
      res.json(history);
    } catch (error) {
      console.error("Error fetching history:", error);
      res.status(500).json({ message: "Failed to fetch history" });
    }
  });

  await seedDatabase();

  return httpServer;
}

async function seedDatabase() {
  const history = await storage.getFeedbackHistory();
  if (history.length === 0) {
    const examples = [
      {
        question: "Tell me about a time you failed.",
        sentiment: "negative",
        feedback: "Your answer focused too much on external factors rather than your own actions. You missed an opportunity to show accountability and growth. Next time, use the STAR method to structure your response: Situation, Task, Action, Result. Focus on what *you* did to resolve the issue and what you learned from it.",
      },
      {
        question: "Explain the concept of closures in JavaScript.",
        sentiment: "positive",
        feedback: "Excellent explanation. You clearly defined closures and provided a practical example. Your analogy was spot-on and demonstrated a deep understanding of lexical scoping. To make it even better, you could mention a common use case like data privacy or memoization.",
      },
      {
        question: "How do you handle conflict with a coworker?",
        sentiment: "positive",
        feedback: "Great response. You showed maturity and a collaborative mindset. I liked how you emphasized active listening and finding common ground. Your example was relevant and showed a positive outcome. Keep this level of professionalism in your future answers.",
      },
      {
        question: "What is your greatest weakness?",
        sentiment: "negative",
        feedback: "This answer sounded a bit cliché ('I work too hard'). It comes off as disingenuous. Choose a real weakness that isn't a dealbreaker for the role, and more importantly, explain the steps you are taking to improve it. This shows self-awareness and a growth mindset.",
      }
    ];

    for (const ex of examples) {
      const questionHash = createHash('sha256').update(ex.question).digest('hex');
      await storage.createFeedback({
        question: ex.question,
        questionHash,
        sentiment: ex.sentiment as "positive" | "negative",
        feedback: ex.feedback,
      });
    }
    console.log("Database seeded with example feedback.");
  }
}
