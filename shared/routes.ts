import { z } from "zod";
import { insertFeedbackSchema, feedbackHistory, type GenerateFeedbackRequest } from "./schema";

export type { GenerateFeedbackRequest };

export const api = {
  feedback: {
    generate: {
      method: "POST" as const,
      path: "/api/generate-feedback",
      input: z.object({
        question: z.string().min(1),
        sentiment: z.enum(["positive", "negative", "average"]),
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
    },
    collective: {
      method: "POST" as const,
      path: "/api/generate-collective-feedback",
      input: z.object({
        limit: z.number().default(10),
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
    }
  },
};
