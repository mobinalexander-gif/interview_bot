import { pgTable, text, serial, timestamp, boolean } from "drizzle-orm/pg-core";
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

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  passwordHash: text("password_hash").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
  passwordHash: true,
}).extend({
  password: z.string().min(8, "Password must be at least 8 characters"),
  name: z.string().min(1, "Name is required"),
  email: z.string().email("Invalid email address"),
});

export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;

export type GenerateFeedbackRequest = {
  question: string;
  sentiment: "positive" | "negative" | "average";
};

export type GenerateFeedbackResponse = {
  feedback: string;
};
