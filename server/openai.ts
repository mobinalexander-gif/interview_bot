import OpenAI from "openai";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY || process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
  ...(process.env.AI_INTEGRATIONS_OPENAI_BASE_URL && !process.env.OPENAI_API_KEY
    ? { baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL }
    : {}),
});

export async function generateAIFeedback(
  question: string,
  sentiment: "positive" | "negative" | "average",
  previousFeedback: string[]
): Promise<string> {
  try {
    const openingStyles = [
      "Direct observation",
      "Impact-based statement",
      "Strength-first comment",
      "Gap-first comment",
      "Interviewer impression"
    ];
    const randomStyle = openingStyles[Math.floor(Math.random() * openingStyles.length)];
    const wordCount = Math.floor(Math.random() * 11) + 30; // 30 to 40

    const systemPrompt = `You are a technical interviewer writing concise feedback.

    Question:
    "{QUESTION}"

    Evaluation:
    {SENTIMENT}

    Opening instruction:
    {OPENING_STYLE}

    STRICT CONSTRAINTS:
    - Generate EXACTLY {WORD_COUNT} words
    - First sentence must be unique
    - Do NOT start with:
      "The answer", "The response", "The solution", "Overall"
    - Plain text only

    Avoid repeating or paraphrasing:
    {LAST_10_FEEDBACKS}

    Return only the feedback text.`;

    const sentimentLabel =
      sentiment === "positive" ? "POSITIVE — candidate answered well, highlight strengths" :
      sentiment === "average" ? "AVERAGE — candidate showed some competence; write a balanced but encouraging review, acknowledge effort and note one area to develop" :
      "NEGATIVE — candidate struggled, write constructive critical feedback";

    const finalPrompt = systemPrompt
      .replace("{QUESTION}", question)
      .replace("{SENTIMENT}", sentimentLabel)
      .replace("{OPENING_STYLE}", randomStyle)
      .replace("{WORD_COUNT}", wordCount.toString())
      .replace("{LAST_10_FEEDBACKS}", previousFeedback.length > 0 ? previousFeedback.map(f => `- ${f}`).join("\n") : "None");

    const response = await openai.chat.completions.create({
      model: "gpt-5.1",
      messages: [
        { role: "user", content: finalPrompt }
      ],
      temperature: 0.8,
      max_completion_tokens: 500,
    });

    return response.choices[0].message.content?.trim() || "Unable to generate feedback at this time.";
  } catch (error) {
    console.error("OpenAI API Error:", error);
    // Fallback if AI fails
    return `(Fallback) Based on the ${sentiment} sentiment, ensure the answer addresses the core of the question "${question}" with sufficient depth and clarity.`;
  }
}

export async function analyzeScreenshot(imageBase64: string): Promise<{ questions: string[] }> {
  try {
    const response = await openai.chat.completions.create({
      model: "gpt-5.1",
      messages: [
        {
          role: "user",
          content: [
            {
              type: "text",
              text: `You are analyzing a screenshot of an interview or assessment page. Extract all interview questions visible on the screen.

RULES:
- Return ONLY the interview questions as a JSON array of strings
- IMPORTANT: If a question has a serial/question number (e.g. "1.", "Q1", "Question 3"), ALWAYS include it at the start of the string exactly as shown
- Each string should be the EXACT full question text as it appears on screen, including any leading number
- Copy the question text verbatim — do not paraphrase, reword, or add punctuation
- Ignore any UI elements, buttons, labels, ratings, or non-question text
- Ignore headings like "Interview Feedback", "Questions", etc.
- Ignore answer text, candidate responses, or feedback text
- If no questions are found, return an empty array
- Do NOT include any markdown formatting or code blocks

Examples of expected output:
{"questions": ["1. Tell me about yourself", "2. What are your strengths?", "3. Describe a challenging project"]}
{"questions": ["Q1. How do you handle pressure?", "Q2. What motivates you?"]}

Return format: {"questions": ["1. question text", "2. question text", ...]}`
            },
            {
              type: "image_url",
              image_url: {
                url: `data:image/png;base64,${imageBase64}`,
              },
            },
          ],
        },
      ],
      max_completion_tokens: 2000,
      response_format: { type: "json_object" },
    });

    const content = response.choices[0].message.content?.trim() || '{"questions": []}';
    try {
      const cleaned = content.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
      const parsed = JSON.parse(cleaned);
      return { questions: Array.isArray(parsed.questions) ? parsed.questions : [] };
    } catch {
      const matches = content.match(/"([^"]{15,})"/g);
      if (matches && matches.length > 0) {
        return { questions: matches.map(m => m.replace(/^"|"$/g, '')) };
      }
      return { questions: [] };
    }
  } catch (error) {
    console.error("Vision API Error:", error);
    throw new Error("Failed to analyze screenshot");
  }
}

function stripSerialNumber(q: string): string {
  return q.replace(/^\s*(Q?\d+[\.\)\-:]\s*)/i, "").trim();
}

function extractSerialNumber(q: string): number {
  const match = q.match(/^\s*Q?(\d+)[\.\)\-:]/i);
  return match ? parseInt(match[1], 10) : Infinity;
}

function normalizeQuestion(q: string): string {
  return stripSerialNumber(q).toLowerCase()
    .replace(/[?.!,;:'"]+$/g, "")
    .replace(/[?.!,;:'"]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function similarity(a: string, b: string): number {
  const arrA = normalizeQuestion(a).split(" ").filter(w => w.length > 2);
  const arrB = normalizeQuestion(b).split(" ").filter(w => w.length > 2);
  if (arrA.length === 0 || arrB.length === 0) return 0;
  const setB = new Set(arrB);
  let overlap = 0;
  arrA.forEach(w => { if (setB.has(w)) overlap++; });
  return overlap / Math.max(arrA.length, arrB.length);
}

function isDuplicateQuestion(candidate: string, existing: string[]): boolean {
  const normCandidate = normalizeQuestion(candidate);
  for (const e of existing) {
    const normExisting = normalizeQuestion(e);
    if (normCandidate === normExisting) return true;
    if (normCandidate.includes(normExisting) || normExisting.includes(normCandidate)) return true;
    if (similarity(candidate, e) >= 0.7) return true;
  }
  return false;
}

export async function analyzeMultipleScreenshots(imagesBase64: string[]): Promise<{ questions: string[] }> {
  const allQuestions: string[] = [];

  const results = await Promise.all(
    imagesBase64.map((img) => analyzeScreenshot(img).catch(() => ({ questions: [] })))
  );

  for (const result of results) {
    for (const q of result.questions) {
      const trimmed = q.trim();
      if (trimmed.length === 0) continue;
      if (!isDuplicateQuestion(trimmed, allQuestions)) {
        allQuestions.push(trimmed);
      }
    }
  }

  allQuestions.sort((a, b) => extractSerialNumber(a) - extractSerialNumber(b));

  return { questions: allQuestions };
}

export async function generateCollectiveAIFeedback(
  history: { question: string; feedback: string; sentiment: string }[],
  previousSummaries: string[],
  sentiment: "positive" | "negative"
): Promise<string> {
  try {
    const questionPoints = history.map((h, i) => `${h.question}: ${h.sentiment.toUpperCase()}`).join("\n");

    const avoidSection = previousSummaries.length > 0
      ? `\nPREVIOUS SUMMARIES (DO NOT reuse similar sentences, statements, or bullet points from these):\n${previousSummaries.map((s, i) => `--- Summary ${i + 1} ---\n${s}`).join("\n\n")}\n`
      : "";

    const prompt = `You are a senior technical interviewer providing final interview feedback.

Interview Coverage:
Below are summarized points from the last 10 interview questions answered by the candidate:

${questionPoints}

Final Evaluation:
${sentiment.toUpperCase()}
${avoidSection}
STRICT RULES (DO NOT BREAK):
- Generate a consolidated final feedback summary
- The prose portion must be between 80 to 120 words (do NOT count bullet-point words toward this limit)
- Do NOT mention individual question numbers
- Do NOT repeat or paraphrase any sentence, phrase, or bullet point from the previous summaries listed above
- Use fresh vocabulary, different sentence structures, and new angles each time
- No headings, no labels

FORMAT:
- Start with a prose paragraph (80-120 words)
- Then add 3-5 concise bullet points highlighting specific strengths or areas for improvement
- Bullet points should use "•" prefix and be on separate lines
- Each bullet point must be unique and not overlap with bullets from previous summaries

Tone Guidelines:
- POSITIVE: Emphasize overall strengths, consistency, confidence, and readiness
- NEGATIVE: Emphasize overall gaps, missing depth, patterns of weakness, and improvement areas
- Feedback must sound like an end-of-interview verdict from an experienced interviewer

Return only the final feedback text.`;

    const response = await openai.chat.completions.create({
      model: "gpt-5.1",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.7,
      max_completion_tokens: 1000,
    });

    return response.choices[0].message.content?.trim() || "Unable to generate collective feedback.";
  } catch (error) {
    console.error("Collective AI Error:", error);
    return "Failed to generate collective summary. Please review the individual history items.";
  }
}

export async function generateSessionCollectiveFeedback(
  questions: { question: string; sentiment: "positive" | "negative" | "average" }[]
): Promise<string> {
  try {
    const questionLines = questions.map((q, i) => {
      const label = q.sentiment === "positive" ? "STRONG" : q.sentiment === "average" ? "AVERAGE" : "NEEDS IMPROVEMENT";
      return `${i + 1}. ${q.question} — ${label}`;
    }).join("\n");

    const positiveCount = questions.filter(q => q.sentiment === "positive").length;
    const negativeCount = questions.filter(q => q.sentiment === "negative").length;
    const averageCount = questions.filter(q => q.sentiment === "average").length;
    const overallTone = positiveCount + averageCount >= negativeCount ? "leaning positive" : "leaning negative";

    const prompt = `You are a senior technical interviewer writing a consolidated session summary.

The candidate was evaluated on the following questions during this interview session:

${questionLines}

Overall impression: ${overallTone} (${positiveCount} strong, ${averageCount} average, ${negativeCount} needs improvement out of ${questions.length} questions)

STRICT RULES:
- Write a prose paragraph between 75 and 125 words (do NOT count bullet-point words toward this limit)
- Then add EXACTLY 5 concise bullet points summarizing key strengths and/or areas for improvement
- Bullet points use "•" prefix on separate lines
- Do NOT mention question numbers
- Do NOT use headings or labels
- The summary should read as a holistic interview verdict, not a question-by-question recap
- Reference specific topics from the questions when highlighting strengths or gaps
- Tone should match the overall impression: praise strengths if positive-leaning, highlight improvement areas if negative-leaning

Return only the feedback text (prose paragraph followed by 5 bullet points).`;

    const response = await openai.chat.completions.create({
      model: "gpt-5.1",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.7,
      max_completion_tokens: 1000,
    });

    return response.choices[0].message.content?.trim() || "Unable to generate session summary.";
  } catch (error) {
    console.error("Session Collective AI Error:", error);
    return "Failed to generate session summary. Please try again.";
  }
}
