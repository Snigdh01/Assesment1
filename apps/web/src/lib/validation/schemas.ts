import { z } from "zod";

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Email address is required.")
    .email("Enter a valid email address."),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .max(128, "Password must be at most 128 characters."),
});

export const createOrganizationSchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, "Organization name must be at least 3 characters.")
    .max(80, "Organization name cannot exceed 80 characters."),
  slug: z
    .string()
    .trim()
    .min(2, "Slug must be at least 2 characters.")
    .max(40, "Slug cannot exceed 40 characters.")
    .regex(
      /^[a-z0-9-]+$/,
      "Slug may contain only lowercase letters, numbers, and hyphens.",
    ),
  plan: z.enum(["starter", "growth", "enterprise"]),
});

export const inviteMemberSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Work email is required.")
    .email("Enter a valid work email address."),
  role: z.enum(["org_owner", "project_manager", "team_member", "auditor"]),
});

export const createProjectSchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, "Project name must be at least 3 characters.")
    .max(100, "Project name cannot exceed 100 characters."),
  key: z
    .string()
    .trim()
    .min(2, "Project key must be 2 to 8 characters.")
    .max(8, "Project key must be 2 to 8 characters.")
    .regex(
      /^[A-Z0-9]+$/,
      "Project key must use uppercase letters and numbers only.",
    ),
  description: z
    .string()
    .trim()
    .min(10, "Provide a concise project description (at least 10 characters).")
    .max(500, "Description cannot exceed 500 characters."),
  dueDate: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Due date must follow YYYY-MM-DD format."),
});

export const createTaskSchema = z.object({
  projectId: z.string().trim().min(1, "Select a project."),
  title: z
    .string()
    .trim()
    .min(3, "Task title must be at least 3 characters.")
    .max(120, "Task title cannot exceed 120 characters."),
  description: z
    .string()
    .trim()
    .min(5, "Task description must be at least 5 characters.")
    .max(500, "Task description cannot exceed 500 characters."),
  priority: z.enum(["low", "medium", "high", "urgent"]),
  assigneeName: z
    .string()
    .trim()
    .min(2, "Assignee name is required.")
    .max(60, "Assignee name is too long."),
  dueDate: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Due date must follow YYYY-MM-DD format."),
});

export const updateTaskStatusSchema = z.object({
  status: z.enum(["todo", "in_progress", "in_review", "done"]),
  expectedVersion: z.number().int().positive(),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type CreateOrganizationInput = z.infer<typeof createOrganizationSchema>;
export type InviteMemberInput = z.infer<typeof inviteMemberSchema>;
export type CreateProjectInput = z.infer<typeof createProjectSchema>;
export type CreateTaskInput = z.infer<typeof createTaskSchema>;
export type UpdateTaskStatusInput = z.infer<typeof updateTaskStatusSchema>;
