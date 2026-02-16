import OpenAI from "openai";

// Initialize OpenAI client using the environment variables provided by Replit AI Integrations
const openai = new OpenAI({
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
});

export async function generateAIFeedback(
  question: string,
  sentiment: "positive" | "negative",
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

    const finalPrompt = systemPrompt
      .replace("{QUESTION}", question)
      .replace("{SENTIMENT}", sentiment.toUpperCase())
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

export async function generateCollectiveAIFeedback(
  history: { question: string; feedback: string; sentiment: string }[]
): Promise<string> {
  try {
    const prompt = `You are a senior technical interviewer reviewing a candidate's recent performance across 10 questions.
    
    Data:
    ${history.map((h, i) => `${i + 1}. Question: ${h.question}\n   Sentiment: ${h.sentiment.toUpperCase()}\n   Feedback: ${h.feedback}`).join("\n\n")}
    
    Task:
    Provide a collective summary of the candidate's performance.
    Identify themes, recurring strengths, and key areas for improvement.
    
    Requirements:
    - Use clear bullet points.
    - Separate into "Positive Trends" and "Areas for Development".
    - Be concise but insightful.
    - Sound professional and constructive.
    
    Return only the bulleted feedback.`;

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
