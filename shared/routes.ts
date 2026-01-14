import { z } from 'zod';
import { insertUserSchema, insertTestSchema, insertAssignmentSchema, insertAnswerSchema } from './schema';

export const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  notFound: z.object({
    message: z.string(),
  }),
  internal: z.object({
    message: z.string(),
  }),
  unauthorized: z.object({
    message: z.string(),
  }),
};

export const api = {
  auth: {
    login: {
      method: 'POST' as const,
      path: '/api/login',
      input: z.object({ username: z.string(), password: z.string() }),
      responses: {
        200: insertUserSchema.omit({ password: true }).extend({ id: z.number() }),
        401: errorSchemas.unauthorized,
      },
    },
    logout: {
      method: 'POST' as const,
      path: '/api/logout',
      responses: {
        200: z.object({ message: z.string() }),
      },
    },
    me: {
      method: 'GET' as const,
      path: '/api/user',
      responses: {
        200: insertUserSchema.omit({ password: true }).extend({ id: z.number() }).nullable(),
      },
    },
  },
  users: {
    list: {
      method: 'GET' as const,
      path: '/api/users', // For admin/psychologist to see clients
      responses: {
        200: z.array(insertUserSchema.omit({ password: true }).extend({ id: z.number() })),
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/users',
      input: insertUserSchema,
      responses: {
        201: insertUserSchema.omit({ password: true }).extend({ id: z.number() }),
        400: errorSchemas.validation,
      },
    },
  },
  tests: {
    list: {
      method: 'GET' as const,
      path: '/api/tests',
      responses: {
        200: z.array(insertTestSchema.extend({ id: z.number() })),
      },
    },
    get: {
      method: 'GET' as const,
      path: '/api/tests/:id',
      responses: {
        200: z.any(), // Complex type TestWithDetails
        404: errorSchemas.notFound,
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/tests',
      input: z.object({
        test: insertTestSchema,
        scales: z.array(z.object({ name: z.string(), description: z.string().optional() })),
        questions: z.array(z.object({
          text: z.string(),
          type: z.enum(["likert", "choice"]),
          order: z.number(),
          scaleIndex: z.number().optional(), // Index in the scales array above
          options: z.array(z.object({ text: z.string(), value: z.number(), order: z.number() }))
        }))
      }),
      responses: {
        201: insertTestSchema.extend({ id: z.number() }),
      },
    }
  },
  assignments: {
    list: {
      method: 'GET' as const,
      path: '/api/assignments',
      responses: {
        200: z.array(z.any()), // AssignmentWithDetails
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/assignments',
      input: z.object({
        userIds: z.array(z.number()),
        testId: z.number(),
      }),
      responses: {
        201: z.array(insertAssignmentSchema.extend({ id: z.number() })),
      },
    },
    submit: {
      method: 'POST' as const,
      path: '/api/assignments/:id/submit',
      input: z.object({
        answers: z.array(z.object({
          questionId: z.number(),
          selectedOptionId: z.number().optional(),
          value: z.number(),
        }))
      }),
      responses: {
        200: z.object({ message: z.string() }),
      },
    },
    get: {
      method: 'GET' as const,
      path: '/api/assignments/:id',
      responses: {
        200: z.any(),
        404: errorSchemas.notFound,
      },
    }
  },
  analytics: {
    dashboard: {
      method: 'GET' as const,
      path: '/api/analytics/dashboard',
      responses: {
        200: z.object({
          activeClients: z.number(),
          completedTests: z.number(),
          recentActivity: z.array(z.any()),
        }),
      },
    }
  }
};

export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}
