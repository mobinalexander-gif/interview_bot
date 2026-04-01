import { pgTable, text, serial, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const feedbackHistory = pgTable("feedback_history", {
  id: serial("id").primaryKey(),
  questionHash: text("question_hash").notNull(),
  question: text("question").notNull(),
  feedback: text("feedback").notNull(),
  sentiment: text("sentiment").notNull(), // "positive" | "negative"
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertFeedbackSchema = createInsertSchema(feedbackHistory).omit({
  id: true,
  createdAt: true,
});

export type FeedbackHistory = typeof feedbackHistory.$inferSelect;
export type InsertFeedback = z.infer<typeof insertFeedbackSchema>;

export const collectiveSummaries = pgTable("collective_summaries", {
  id: serial("id").primaryKey(),
  summary: text("summary").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type CollectiveSummary = typeof collectiveSummaries.$inferSelect;

export type GenerateFeedbackRequest = {
  question: string;
  sentiment: "positive" | "negative" | "average";
};

export type GenerateFeedbackResponse = {
  feedback: string;
};
