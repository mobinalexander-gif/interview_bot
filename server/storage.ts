import { db } from "./db";
import { feedbackHistory, type InsertFeedback, type FeedbackHistory } from "@shared/schema";
import { eq, desc } from "drizzle-orm";

export interface IStorage {
  getFeedbackHistory(): Promise<FeedbackHistory[]>;
  getFeedbackByHash(questionHash: string, limit?: number): Promise<FeedbackHistory[]>;
  createFeedback(feedback: InsertFeedback): Promise<FeedbackHistory>;
}

export class DatabaseStorage implements IStorage {
  async getFeedbackHistory(): Promise<FeedbackHistory[]> {
    return await db.select().from(feedbackHistory).orderBy(desc(feedbackHistory.createdAt));
  }

  async getFeedbackByHash(questionHash: string, limit: number = 10): Promise<FeedbackHistory[]> {
    return await db.select()
      .from(feedbackHistory)
      .where(eq(feedbackHistory.questionHash, questionHash))
      .orderBy(desc(feedbackHistory.createdAt))
      .limit(limit);
  }

  async createFeedback(insertFeedback: InsertFeedback): Promise<FeedbackHistory> {
    const [feedback] = await db.insert(feedbackHistory).values(insertFeedback).returning();
    return feedback;
  }
}

export const storage = new DatabaseStorage();
