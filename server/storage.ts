import { db } from "./db";
import { feedbackHistory, collectiveSummaries, users, type InsertFeedback, type FeedbackHistory, type CollectiveSummary, type User } from "@shared/schema";
import { eq, desc } from "drizzle-orm";

export interface IStorage {
  getFeedbackHistory(): Promise<FeedbackHistory[]>;
  getFeedbackByHash(questionHash: string, limit?: number): Promise<FeedbackHistory[]>;
  createFeedback(feedback: InsertFeedback): Promise<FeedbackHistory>;
  getRecentCollectiveSummaries(limit?: number): Promise<CollectiveSummary[]>;
  createCollectiveSummary(summary: string): Promise<CollectiveSummary>;
  getUserByEmail(email: string): Promise<User | undefined>;
  getUserById(id: number): Promise<User | undefined>;
  createUser(email: string, name: string, passwordHash: string): Promise<User>;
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

  async getRecentCollectiveSummaries(limit: number = 10): Promise<CollectiveSummary[]> {
    return await db.select()
      .from(collectiveSummaries)
      .orderBy(desc(collectiveSummaries.createdAt))
      .limit(limit);
  }

  async createCollectiveSummary(summary: string): Promise<CollectiveSummary> {
    const [result] = await db.insert(collectiveSummaries).values({ summary }).returning();
    return result;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user;
  }

  async getUserById(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async createUser(email: string, name: string, passwordHash: string): Promise<User> {
    const [user] = await db.insert(users).values({ email, name, passwordHash }).returning();
    return user;
  }
}

export const storage = new DatabaseStorage();
