import { pgTable, text, serial, integer, boolean, timestamp, jsonb } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// === TABLE DEFINITIONS ===

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  role: text("role", { enum: ["admin", "psychologist", "client"] }).notNull().default("client"),
  fullName: text("full_name").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const tests = pgTable("tests", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  authorId: integer("author_id").references(() => users.id), // Null for system tests
  isSystem: boolean("is_system").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  interpretationRules: jsonb("interpretation_rules"), // JSON for complex scoring norms
});

export const scales = pgTable("scales", {
  id: serial("id").primaryKey(),
  testId: integer("test_id").references(() => tests.id).notNull(),
  name: text("name").notNull(),
  description: text("description"),
});

export const questions = pgTable("questions", {
  id: serial("id").primaryKey(),
  testId: integer("test_id").references(() => tests.id).notNull(),
  scaleId: integer("scale_id").references(() => scales.id), // Can be null if not attached to a specific scale directly
  text: text("text").notNull(),
  order: integer("order").notNull(),
  type: text("type", { enum: ["likert", "choice"] }).notNull().default("likert"),
});

export const options = pgTable("options", {
  id: serial("id").primaryKey(),
  questionId: integer("question_id").references(() => questions.id).notNull(),
  text: text("text").notNull(),
  value: integer("value").notNull(),
  order: integer("order").notNull(),
});

export const assignments = pgTable("assignments", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(), // Client
  testId: integer("test_id").references(() => tests.id).notNull(),
  assignedById: integer("assigned_by_id").references(() => users.id),
  status: text("status", { enum: ["new", "in_progress", "completed"] }).default("new"),
  assignedAt: timestamp("assigned_at").defaultNow(),
  completedAt: timestamp("completed_at"),
});

export const answers = pgTable("answers", {
  id: serial("id").primaryKey(),
  assignmentId: integer("assignment_id").references(() => assignments.id).notNull(),
  questionId: integer("question_id").references(() => questions.id).notNull(),
  selectedOptionId: integer("selected_option_id").references(() => options.id),
  value: integer("value").notNull(), // Numeric value for scoring
});

export const results = pgTable("results", {
  id: serial("id").primaryKey(),
  assignmentId: integer("assignment_id").references(() => assignments.id).notNull(),
  scaleId: integer("scale_id").references(() => scales.id), // Null if it's a total score
  score: integer("score").notNull(),
  interpretation: text("interpretation"),
});

// === RELATIONS ===
export const usersRelations = relations(users, ({ many }) => ({
  assignedTests: many(assignments, { relationName: "clientAssignments" }),
  createdTests: many(tests),
}));

export const testsRelations = relations(tests, ({ one, many }) => ({
  author: one(users, {
    fields: [tests.authorId],
    references: [users.id],
  }),
  scales: many(scales),
  questions: many(questions),
  assignments: many(assignments),
}));

export const assignmentsRelations = relations(assignments, ({ one, many }) => ({
  user: one(users, {
    fields: [assignments.userId],
    references: [users.id],
    relationName: "clientAssignments"
  }),
  test: one(tests, {
    fields: [assignments.testId],
    references: [tests.id],
  }),
  answers: many(answers),
  results: many(results),
}));

// === ZOD SCHEMAS ===
export const insertUserSchema = createInsertSchema(users).omit({ id: true, createdAt: true });
export const insertTestSchema = createInsertSchema(tests).omit({ id: true, createdAt: true });
export const insertScaleSchema = createInsertSchema(scales).omit({ id: true });
export const insertQuestionSchema = createInsertSchema(questions).omit({ id: true });
export const insertOptionSchema = createInsertSchema(options).omit({ id: true });
export const insertAssignmentSchema = createInsertSchema(assignments).omit({ id: true, assignedAt: true, completedAt: true, status: true });
export const insertAnswerSchema = createInsertSchema(answers).omit({ id: true });

// === TYPES ===
export type User = typeof users.$inferSelect;
export type Test = typeof tests.$inferSelect;
export type Scale = typeof scales.$inferSelect;
export type Question = typeof questions.$inferSelect;
export type Option = typeof options.$inferSelect;
export type Assignment = typeof assignments.$inferSelect;
export type Answer = typeof answers.$inferSelect;
export type Result = typeof results.$inferSelect;

export type InsertUser = z.infer<typeof insertUserSchema>;
export type InsertTest = z.infer<typeof insertTestSchema>;
export type InsertAssignment = z.infer<typeof insertAssignmentSchema>;

// Complex types for frontend
export type TestWithDetails = Test & {
  scales: Scale[];
  questions: (Question & { options: Option[] })[];
};

export type AssignmentWithDetails = Assignment & {
  test: Test;
  user: User;
  results: Result[];
};
