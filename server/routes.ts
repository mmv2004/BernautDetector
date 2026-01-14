import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { api, errorSchemas } from "@shared/routes";
import { z } from "zod";
import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import session from "express-session";
import createMemoryStore from "memorystore";

const MemoryStore = createMemoryStore(session);

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {

  // === AUTH SETUP ===
  app.use(session({
    cookie: { maxAge: 86400000 },
    store: new MemoryStore({ checkPeriod: 86400000 }),
    resave: false,
    saveUninitialized: false,
    secret: process.env.SESSION_SECRET || "keyboard cat"
  }));

  app.use(passport.initialize());
  app.use(passport.session());

  passport.use(new LocalStrategy(async (username, password, done) => {
    try {
      const user = await storage.getUserByUsername(username);
      if (!user) {
        return done(null, false, { message: "Incorrect username." });
      }
      // In production, use bcrypt.compare here
      if (user.password !== password) {
        return done(null, false, { message: "Incorrect password." });
      }
      return done(null, user);
    } catch (err) {
      return done(err);
    }
  }));

  passport.serializeUser((user: any, done) => {
    done(null, user.id);
  });

  passport.deserializeUser(async (id: number, done) => {
    try {
      const user = await storage.getUser(id);
      done(null, user);
    } catch (err) {
      done(err);
    }
  });

  // === AUTH ROUTES ===
  app.post(api.auth.login.path, passport.authenticate("local"), (req, res) => {
    // @ts-ignore
    const { password, ...user } = req.user;
    res.json(user);
  });

  app.post(api.auth.logout.path, (req, res) => {
    req.logout((err) => {
      if (err) return res.status(500).json({ message: "Logout failed" });
      res.json({ message: "Logged out" });
    });
  });

  app.get(api.auth.me.path, (req, res) => {
    if (!req.isAuthenticated()) return res.json(null);
    // @ts-ignore
    const { password, ...user } = req.user;
    res.json(user);
  });

  // === USERS ROUTES ===
  app.get(api.users.list.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).send();
    // In real app, check if admin/psychologist
    const clients = await storage.getUsersByRole("client");
    res.json(clients.map(({ password, ...u }) => u));
  });

  app.post(api.users.create.path, async (req, res) => {
    // In real app, check if admin/psychologist
    try {
      const input = api.users.create.input.parse(req.body);
      const user = await storage.createUser(input);
      // @ts-ignore
      const { password, ...safeUser } = user;
      res.status(201).json(safeUser);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // === TESTS ROUTES ===
  app.get(api.tests.list.path, async (req, res) => {
    const tests = await storage.getTests();
    res.json(tests);
  });

  app.get(api.tests.get.path, async (req, res) => {
    const test = await storage.getTest(Number(req.params.id));
    if (!test) return res.status(404).json({ message: "Test not found" });
    res.json(test);
  });

  app.post(api.tests.create.path, async (req, res) => {
    try {
      const input = api.tests.create.input.parse(req.body);
      const test = await storage.createTest(input.test, input.scales, input.questions);
      res.status(201).json(test);
    } catch (err) {
      console.error(err);
      res.status(400).json({ message: "Invalid test data" });
    }
  });

  // === ASSIGNMENTS ROUTES ===
  app.get(api.assignments.list.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).send();
    // @ts-ignore
    const assignments = await storage.getAssignmentsForUser(req.user.id);
    res.json(assignments);
  });

  app.post(api.assignments.create.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).send();
    try {
      const input = api.assignments.create.input.parse(req.body);
      const created = [];
      for (const userId of input.userIds) {
        const assignment = await storage.createAssignment({
          userId,
          testId: input.testId,
          assignedById: (req.user as any).id,
        });
        created.push(assignment);
      }
      res.status(201).json(created);
    } catch (err) {
      res.status(400).json({ message: "Failed to assign" });
    }
  });

  app.get(api.assignments.get.path, async (req, res) => {
    const assignment = await storage.getAssignment(Number(req.params.id));
    if (!assignment) return res.status(404).json({ message: "Not found" });
    res.json(assignment);
  });

  app.post(api.assignments.submit.path, async (req, res) => {
    try {
      const input = api.assignments.submit.input.parse(req.body);
      await storage.submitAnswers(Number(req.params.id), input.answers);
      await storage.updateAssignmentStatus(Number(req.params.id), "completed");
      await storage.calculateResults(Number(req.params.id));
      res.json({ message: "Submitted" });
    } catch (err) {
      res.status(400).json({ message: "Failed to submit" });
    }
  });

  // === ANALYTICS ===
  app.get(api.analytics.dashboard.path, async (req, res) => {
    // Mock data for dashboard
    res.json({
      activeClients: 12,
      completedTests: 45,
      recentActivity: []
    });
  });

  // === SEED DATA ===
  await seedDatabase();

  return httpServer;
}

async function seedDatabase() {
  const existingTests = await storage.getTests();
  if (existingTests.length > 0) return;

  console.log("Seeding database...");

  // Create Admin
  await storage.createUser({
    username: "admin",
    password: "password123",
    role: "admin",
    fullName: "System Admin"
  });

  // Create Psychologist
  await storage.createUser({
    username: "doctor",
    password: "password123",
    role: "psychologist",
    fullName: "Dr. House"
  });

  // Create Client
  await storage.createUser({
    username: "client",
    password: "password123",
    role: "client",
    fullName: "John Doe"
  });

  // Seed MBI (Maslach Burnout Inventory) - SIMPLIFIED VERSION
  await storage.createTest(
    {
      title: "MBI - Maslach Burnout Inventory",
      description: "Standard methodology for diagnosing professional burnout.",
      isSystem: true,
      authorId: null
    },
    [
      { name: "Emotional Exhaustion", description: "Feelings of being emotionally overextended and exhausted by one's work." },
      { name: "Depersonalization", description: "Unfeeling and impersonal response toward recipients of one's service, care treatment, or instruction." },
      { name: "Personal Accomplishment", description: "Feelings of competence and successful achievement in one's work." }
    ],
    [
      { text: "I feel emotionally drained from my work.", type: "likert", order: 1, scaleIndex: 0, options: mbiOptions() },
      { text: "I feel used up at the end of the workday.", type: "likert", order: 2, scaleIndex: 0, options: mbiOptions() },
      { text: "I feel fatigued when I get up in the morning and have to face another day on the job.", type: "likert", order: 3, scaleIndex: 0, options: mbiOptions() },
      { text: "I feel I treat some patients as if they were impersonal objects.", type: "likert", order: 4, scaleIndex: 1, options: mbiOptions() },
      { text: "I feel I've become more callous toward people since I took this job.", type: "likert", order: 5, scaleIndex: 1, options: mbiOptions() },
      { text: "I deal very effectively with the problems of my patients.", type: "likert", order: 6, scaleIndex: 2, options: mbiOptions() },
      { text: "I feel I'm positively influencing other people's lives through my work.", type: "likert", order: 7, scaleIndex: 2, options: mbiOptions() },
    ]
  );
}

function mbiOptions() {
  return [
    { text: "Never", value: 0, order: 0 },
    { text: "A few times a year", value: 1, order: 1 },
    { text: "Once a month", value: 2, order: 2 },
    { text: "A few times a month", value: 3, order: 3 },
    { text: "Once a week", value: 4, order: 4 },
    { text: "A few times a week", value: 5, order: 5 },
    { text: "Every day", value: 6, order: 6 },
  ];
}
