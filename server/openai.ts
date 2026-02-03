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
    const systemPrompt = `You are a senior technical interviewer providing feedback to a candidate or an interviewer on how a question was answered or could be improved. 
    Your goal is to provide constructive, professional feedback based on the sentiment provided.
    
    If the sentiment is POSITIVE:
    - Highlight strengths, clarity, confidence, and real-world relevance.
    - Be encouraging but specific about what was good.
    
    If the sentiment is NEGATIVE:
    - Point out gaps, missing depth, structural issues, or lack of clarity.
    - Provide specific improvement suggestions.
    - Maintain a constructive but firm tone.
    
    STRICT Constraints:
    - Feedback MUST be between 30 and 40 words.
    - Do NOT exceed 40 words.
    - Sound like a real senior interviewer.
    - Avoid repetition of previous feedback provided below.
    - Return ONLY the feedback text.

    STRICT OPENING RULES:
    - The FIRST SENTENCE must NOT start with the same wording as previous feedback.
    - Do NOT start with: "The answer", "The response", "The solution", "This answer", "Overall".
    - Vary the opening style every time.
    - Do not repeat sentence structures used previously.
    
    Opening styles to rotate between:
    - Direct observation
    - Impact-based statement
    - Strength-first comment
    - Gap-first comment
    - Interviewer impression
    `;

    const userPrompt = `
    Question: "${question}"
    Sentiment: ${sentiment.toUpperCase()}
    
    Previous Feedback to Avoid:
    ${previousFeedback.length > 0 ? previousFeedback.map(f => `- ${f}`).join("\n") : "None"}
    
    Generate feedback now.
    `;

    const response = await openai.chat.completions.create({
      model: "gpt-5.1",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt }
      ],
      temperature: 0.7,
      max_completion_tokens: 500,
    });

    return response.choices[0].message.content || "Unable to generate feedback at this time.";
  } catch (error) {
    console.error("OpenAI API Error:", error);
    // Fallback if AI fails
    return `(Fallback) Based on the ${sentiment} sentiment, ensure the answer addresses the core of the question "${question}" with sufficient depth and clarity.`;
  }
}
