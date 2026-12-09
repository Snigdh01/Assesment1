import { Router } from "express";
import type { AuthController } from "../controllers/authController.js";
import type { WorkspaceController } from "../controllers/workspaceController.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { createRateLimiter } from "../middleware/rateLimit.js";
import { validateBody, validateQuery } from "../middleware/validate.js";
import type { TokenBlocklist } from "../services/authService.js";
import {
  createCommentSchema,
  createInvitationSchema,
  createMilestoneSchema,
  createOrganizationSchema,
  createProjectSchema,
  createTaskSchema,
  createTeamSchema,
  loginSchema,
  paginationQuerySchema,
  refreshSchema,
  updateTaskSchema,
  webhookEventSchema,
} from "../validation/schemas.js";

export function createV1Router(deps: {
  authController: AuthController;
  workspaceController: WorkspaceController;
  blocklist: TokenBlocklist;
}): Router {
  const router = Router();
  const authGuard = requireAuth(deps.blocklist);
  const authRateLimiter = createRateLimiter({ windowMs: 60_000, maxRequests: 30 });

  // Auth routes (Assessment 04)
  router.post(
    "/auth/login",
    authRateLimiter,
    validateBody(loginSchema),
    deps.authController.login,
  );
  router.post(
    "/auth/refresh",
    authRateLimiter,
    validateBody(refreshSchema),
    deps.authController.refresh,
  );
  router.post("/auth/logout", authGuard, deps.authController.logout);
  router.get("/auth/me", authGuard, deps.authController.me);

  // Organizations (Platform Admin only)
  router.get(
    "/organizations",
    authGuard,
    requireRole(["platform_admin"]),
    validateQuery(paginationQuerySchema),
    deps.workspaceController.listOrganizations,
  );
  router.post(
    "/organizations",
    authGuard,
    requireRole(["platform_admin"]),
    validateBody(createOrganizationSchema),
    deps.workspaceController.createOrganization,
  );

  // Teams & Invitations
  router.get("/teams", authGuard, deps.workspaceController.listTeams);
  router.post(
    "/teams",
    authGuard,
    requireRole(["org_owner", "project_manager"]),
    validateBody(createTeamSchema),
    deps.workspaceController.createTeam,
  );

  router.get(
    "/invitations",
    authGuard,
    requireRole(["org_owner", "platform_admin"]),
    deps.workspaceController.listInvitations,
  );
  router.post(
    "/invitations",
    authGuard,
    requireRole(["org_owner", "platform_admin"]),
    validateBody(createInvitationSchema),
    deps.workspaceController.createInvitation,
  );

  // Projects & Milestones
  router.get(
    "/projects",
    authGuard,
    validateQuery(paginationQuerySchema),
    deps.workspaceController.listProjects,
  );
  router.get(
    "/projects/:projectId",
    authGuard,
    deps.workspaceController.getProject,
  );
  router.post(
    "/projects",
    authGuard,
    requireRole(["project_manager", "org_owner"]),
    validateBody(createProjectSchema),
    deps.workspaceController.createProject,
  );

  router.get(
    "/projects/:projectId/milestones",
    authGuard,
    deps.workspaceController.listMilestones,
  );
  router.post(
    "/projects/:projectId/milestones",
    authGuard,
    requireRole(["project_manager", "org_owner"]),
    validateBody(createMilestoneSchema),
    deps.workspaceController.createMilestone,
  );

  // Tasks, Comments, and Attachments
  router.get(
    "/tasks",
    authGuard,
    validateQuery(paginationQuerySchema),
    deps.workspaceController.listTasks,
  );
  router.post(
    "/tasks",
    authGuard,
    requireRole(["project_manager", "org_owner"]),
    validateBody(createTaskSchema),
    deps.workspaceController.createTask,
  );
  router.patch(
    "/tasks/:taskId",
    authGuard,
    requireRole(["team_member", "project_manager", "org_owner"]),
    validateBody(updateTaskSchema),
    deps.workspaceController.updateTask,
  );
  router.get(
    "/tasks/:taskId/comments",
    authGuard,
    deps.workspaceController.listComments,
  );
  router.post(
    "/tasks/:taskId/comments",
    authGuard,
    requireRole(["team_member", "project_manager", "org_owner"]),
    validateBody(createCommentSchema),
    deps.workspaceController.createComment,
  );
  router.post(
    "/tasks/:taskId/attachments/presign",
    authGuard,
    requireRole(["team_member", "project_manager", "org_owner"]),
    deps.workspaceController.presignAttachment,
  );

  // Activity / Audit logs
  router.get(
    "/audit-events",
    authGuard,
    requireRole(["auditor", "org_owner", "platform_admin"]),
    validateQuery(paginationQuerySchema),
    deps.workspaceController.listAuditEvents,
  );

  // Real-time SSE stream & Dead-letter recovery (Assessment 07)
  router.get("/events/stream", authGuard, deps.workspaceController.streamEvents);
  router.get(
    "/jobs/failed",
    authGuard,
    requireRole(["platform_admin", "org_owner"]),
    deps.workspaceController.listFailedJobs,
  );
  router.post(
    "/jobs/failed/:jobId/recover",
    authGuard,
    requireRole(["platform_admin", "org_owner"]),
    deps.workspaceController.recoverFailedJob,
  );

  // Verified third-party webhooks (Assessment 08)
  router.post(
    "/webhooks/:provider",
    validateBody(webhookEventSchema),
    deps.workspaceController.ingestWebhook,
  );

  return router;
}
