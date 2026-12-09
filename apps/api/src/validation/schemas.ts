import { z } from "zod";

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  status: z.string().trim().optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Valid email is required."),
  password: z.string().min(8, "Password must be at least 8 characters."),
});

export const refreshSchema = z.object({
  refreshToken: z.string().min(16, "Refresh token is required."),
});

export const createOrganizationSchema = z.object({
  name: z.string().trim().min(3).max(80),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(40)
    .regex(/^[a-z0-9-]+$/),
  plan: z.enum(["starter", "growth", "enterprise"]),
});

export const createTeamSchema = z.object({
  name: z.string().trim().min(2).max(60),
});

export const createInvitationSchema = z.object({
  email: z.string().trim().email(),
  role: z.enum(["org_owner", "project_manager", "team_member", "auditor"]),
});

export const createProjectSchema = z.object({
  name: z.string().trim().min(3).max(100),
  key: z
    .string()
    .trim()
    .min(2)
    .max(8)
    .regex(/^[A-Z0-9]+$/),
  description: z.string().trim().min(10).max(500),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export const createMilestoneSchema = z.object({
  title: z.string().trim().min(3).max(100),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export const createTaskSchema = z.object({
  projectId: z.string().trim().min(1),
  milestoneId: z.string().trim().optional(),
  parentTaskId: z.string().trim().optional(),
  title: z.string().trim().min(3).max(120),
  description: z.string().trim().min(5).max(500),
  priority: z.enum(["low", "medium", "high", "urgent"]),
  assigneeUserId: z.string().trim().optional(),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export const updateTaskSchema = z.object({
  status: z.enum(["todo", "in_progress", "in_review", "done"]).optional(),
  priority: z.enum(["low", "medium", "high", "urgent"]).optional(),
  title: z.string().trim().min(3).max(120).optional(),
  expectedVersion: z.number().int().positive(),
});

export const createCommentSchema = z.object({
  body: z.string().trim().min(1).max(2000),
});

export const webhookEventSchema = z.object({
  eventId: z.string().trim().min(4),
  type: z.enum([
    "invoice.paid",
    "subscription.updated",
    "calendar.reminder_ack",
  ]),
  organizationId: z.string().trim().min(1),
  payload: z.record(z.unknown()),
});
