import { z } from "zod";
import { insertFeedbackSchema, feedbackHistory } from "./schema";

export const api = {
  feedback: {
    generate: {
      method: "POST" as const,
      path: "/api/generate-feedback",
      input: z.object({
        question: z.string().min(1),
        sentiment: z.enum(["positive", "negative"]),
      }),
      responses: {
        200: z.object({
          feedback: z.string(),
        }),
        400: z.object({
          message: z.string(),
        }),
        500: z.object({
          message: z.string(),
        }),
      },
    },
    history: {
      method: "GET" as const,
      path: "/api/feedback-history",
      responses: {
        200: z.array(z.custom<typeof feedbackHistory.$inferSelect>()),
      }
    }
  },
};
