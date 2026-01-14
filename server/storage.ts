import { db } from "./db";
import {
  users, tests, scales, questions, options, assignments, answers, results,
  type User, type InsertUser, type Test, type InsertTest,
  type Scale, type Question, type Option, type Assignment, type InsertAssignment,
  type Answer, type Result, type TestWithDetails, type AssignmentWithDetails
} from "@shared/schema";
import { eq, and } from "drizzle-orm";

export interface IStorage {
  // User operations
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  getUsersByRole(role: "client" | "psychologist" | "admin"): Promise<User[]>;

  // Test operations
  getTests(): Promise<Test[]>;
  getTest(id: number): Promise<TestWithDetails | undefined>;
  createTest(test: InsertTest, scales: Omit<Scale, "id" | "testId">[], questions: (Omit<Question, "id" | "testId" | "scaleId"> & { scaleIndex?: number, options: Omit<Option, "id" | "questionId">[] })[]): Promise<Test>;
  
  // Assignment operations
  getAssignmentsForUser(userId: number): Promise<AssignmentWithDetails[]>;
  getAssignment(id: number): Promise<AssignmentWithDetails | undefined>;
  createAssignment(assignment: InsertAssignment): Promise<Assignment>;
  updateAssignmentStatus(id: number, status: "in_progress" | "completed"): Promise<void>;
  
  // Answer operations
  submitAnswers(assignmentId: number, answers: { questionId: number, value: number, selectedOptionId?: number }[]): Promise<void>;
  
  // Result operations
  calculateResults(assignmentId: number): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  async getUsersByRole(role: "client" | "psychologist" | "admin"): Promise<User[]> {
    return db.select().from(users).where(eq(users.role, role));
  }

  async getTests(): Promise<Test[]> {
    return db.select().from(tests);
  }

  async getTest(id: number): Promise<TestWithDetails | undefined> {
    const [test] = await db.select().from(tests).where(eq(tests.id, id));
    if (!test) return undefined;

    const testScales = await db.select().from(scales).where(eq(scales.testId, id));
    const testQuestions = await db.select().from(questions).where(eq(questions.testId, id));
    
    // Fetch options for all questions
    const questionsWithOptions = await Promise.all(testQuestions.map(async (q) => {
      const qOptions = await db.select().from(options).where(eq(options.questionId, q.id)).orderBy(options.order);
      return { ...q, options: qOptions };
    }));

    // Sort questions by order
    questionsWithOptions.sort((a, b) => a.order - b.order);

    return {
      ...test,
      scales: testScales,
      questions: questionsWithOptions
    };
  }

  async createTest(
    testData: InsertTest, 
    scalesData: Omit<Scale, "id" | "testId">[], 
    questionsData: (Omit<Question, "id" | "testId" | "scaleId"> & { scaleIndex?: number, options: Omit<Option, "id" | "questionId">[] })[]
  ): Promise<Test> {
    return await db.transaction(async (tx) => {
      const [test] = await tx.insert(tests).values(testData).returning();
      
      const createdScales = [];
      for (const scale of scalesData) {
        const [s] = await tx.insert(scales).values({ ...scale, testId: test.id }).returning();
        createdScales.push(s);
      }

      for (const q of questionsData) {
        const scaleId = q.scaleIndex !== undefined ? createdScales[q.scaleIndex].id : null;
        const [question] = await tx.insert(questions).values({
          testId: test.id,
          text: q.text,
          type: q.type as "likert" | "choice",
          order: q.order,
          scaleId
        }).returning();

        if (q.options && q.options.length > 0) {
          for (const opt of q.options) {
            await tx.insert(options).values({ ...opt, questionId: question.id });
          }
        }
      }
      return test;
    });
  }

  async getAssignmentsForUser(userId: number): Promise<AssignmentWithDetails[]> {
    const userAssignments = await db.select().from(assignments).where(eq(assignments.userId, userId));
    
    return Promise.all(userAssignments.map(async (a) => {
      const [test] = await db.select().from(tests).where(eq(tests.id, a.testId));
      const [user] = await db.select().from(users).where(eq(users.id, a.userId));
      const assignmentResults = await db.select().from(results).where(eq(results.assignmentId, a.id));
      
      return {
        ...a,
        test,
        user,
        results: assignmentResults
      };
    }));
  }

  async getAssignment(id: number): Promise<AssignmentWithDetails | undefined> {
    const [assignment] = await db.select().from(assignments).where(eq(assignments.id, id));
    if (!assignment) return undefined;

    const [test] = await db.select().from(tests).where(eq(tests.id, assignment.testId));
    const [user] = await db.select().from(users).where(eq(users.id, assignment.userId));
    const assignmentResults = await db.select().from(results).where(eq(results.assignmentId, assignment.id));

    return {
      ...assignment,
      test,
      user,
      results: assignmentResults
    };
  }

  async createAssignment(data: InsertAssignment): Promise<Assignment> {
    const [assignment] = await db.insert(assignments).values(data).returning();
    return assignment;
  }

  async updateAssignmentStatus(id: number, status: "in_progress" | "completed"): Promise<void> {
    await db.update(assignments)
      .set({ status, completedAt: status === "completed" ? new Date() : null })
      .where(eq(assignments.id, id));
  }

  async submitAnswers(assignmentId: number, submissions: { questionId: number, value: number, selectedOptionId?: number }[]): Promise<void> {
    await db.transaction(async (tx) => {
      for (const sub of submissions) {
        await tx.insert(answers).values({
          assignmentId,
          questionId: sub.questionId,
          value: sub.value,
          selectedOptionId: sub.selectedOptionId
        });
      }
    });
  }

  async calculateResults(assignmentId: number): Promise<void> {
    // This is a simplified calculation logic. Real logic would depend on complex test rules.
    // For now, we sum values per scale.
    
    const [assignment] = await db.select().from(assignments).where(eq(assignments.id, assignmentId));
    const testScales = await db.select().from(scales).where(eq(scales.testId, assignment.testId));
    
    if (testScales.length === 0) {
      // If no scales, maybe calculate total score?
      return;
    }

    for (const scale of testScales) {
      // Find questions belonging to this scale
      const scaleQuestions = await db.select().from(questions).where(eq(questions.scaleId, scale.id));
      const scaleQuestionIds = scaleQuestions.map(q => q.id);
      
      if (scaleQuestionIds.length === 0) continue;

      // Sum answers for these questions
      const scaleAnswers = await db.select().from(answers).where(
        and(
          eq(answers.assignmentId, assignmentId),
          // In a real app we'd use 'inArray' but for simplicity let's filter in JS if needed or assuming strict relation
        )
      );

      // Filtering in memory for simplicity to avoid complex join query construction here
      const relevantAnswers = scaleAnswers.filter(a => scaleQuestionIds.includes(a.questionId));
      const score = relevantAnswers.reduce((sum, a) => sum + a.value, 0);

      // Simple interpretation
      let interpretation = "Average";
      if (score < 10) interpretation = "Low";
      if (score > 30) interpretation = "High";

      await db.insert(results).values({
        assignmentId,
        scaleId: scale.id,
        score,
        interpretation
      });
    }
  }
}

export const storage = new DatabaseStorage();
