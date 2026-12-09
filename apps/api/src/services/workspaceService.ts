import crypto from "node:crypto";
import type { DbPool } from "../db/connection.js";
import { AppError } from "../middleware/errorHandler.js";
import { WorkspaceRepository } from "../repositories/workspaceRepository.js";
import type { AuthContext } from "../types/api.js";
import type { JobQueueManager, RealtimeEventBus } from "./queueService.js";

export class WorkspaceService {
  private readonly repo: WorkspaceRepository;

  constructor(
    private readonly db: DbPool,
    private readonly eventBus: RealtimeEventBus,
    private readonly queue: JobQueueManager,
  ) {
    this.repo = new WorkspaceRepository(db);
  }

  listOrganizations(page: number, limit: number) {
    return this.repo.listOrganizations(page, limit);
  }

  async createOrganization(
    input: { name: string; slug: string; plan: string },
    auth: AuthContext,
    requestId: string,
  ) {
    const id = `org_${crypto.randomUUID().slice(0, 8)}`;
    return this.db.transaction(async (tx) => {
      const org = await this.repo.createOrganization(tx, {
        id,
        name: input.name,
        slug: input.slug,
        plan: input.plan,
      });
      await this.repo.insertAuditEvent(tx, {
        organizationId: auth.organizationId,
        actorUserId: auth.userId,
        actorRole: auth.role,
        action: "organization.created",
        resourceType: "organization",
        resourceId: org.id,
        summary: `Provisioned organization ${org.name}`,
        requestId,
      });
      return org;
    });
  }

  listTeams(organizationId: string) {
    return this.repo.listTeams(organizationId);
  }

  createTeam(organizationId: string, name: string, auth: AuthContext, requestId: string) {
    return this.db.transaction(async (tx) => {
      const team = await this.repo.createTeam(tx, organizationId, name);
      await this.repo.insertAuditEvent(tx, {
        organizationId,
        actorUserId: auth.userId,
        actorRole: auth.role,
        action: "team.created",
        resourceType: "team",
        resourceId: team.id,
        summary: `Created team ${team.name}`,
        requestId,
      });
      return team;
    });
  }

  listInvitations(organizationId: string) {
    return this.repo.listInvitations(organizationId);
  }

  async inviteMember(
    input: { email: string; role: string },
    auth: AuthContext,
    requestId: string,
  ) {
    const rawToken = crypto.randomBytes(24).toString("base64url");
    const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");
    const expiresAt = new Date(Date.now() + 72 * 60 * 60 * 1000).toISOString();

    const invitation = await this.db.transaction(async (tx) => {
      const created = await this.repo.createInvitation(tx, {
        organizationId: auth.organizationId,
        email: input.email,
        role: input.role,
        tokenHash,
        invitedByUserId: auth.userId,
        expiresAt,
      });
      await this.repo.insertAuditEvent(tx, {
        organizationId: auth.organizationId,
        actorUserId: auth.userId,
        actorRole: auth.role,
        action: "invitation.created",
        resourceType: "invitation",
        resourceId: created.id,
        summary: `Invited ${created.email} as ${created.role}`,
        requestId,
      });
      return created;
    });

    await this.queue.enqueueNotification({
      idempotencyKey: `invite:${invitation.id}`,
      organizationId: auth.organizationId,
      recipientEmail: invitation.email,
      subject: "You have been invited to WorkSphere",
      body: `Role assigned: ${invitation.role}`,
    });

    return invitation;
  }

  listProjects(
    organizationId: string,
    page: number,
    limit: number,
    status?: string,
  ) {
    return this.repo.listProjects(organizationId, page, limit, status);
  }

  async getProject(projectId: string, organizationId: string) {
    const project = await this.repo.findProjectById(projectId, organizationId);
    if (!project) {
      throw new AppError(404, "PROJECT_NOT_FOUND", "Project not found.");
    }
    return project;
  }

  async createProject(
    input: { name: string; key: string; description: string; dueDate: string },
    auth: AuthContext,
    requestId: string,
  ) {
    const project = await this.db.transaction(async (tx) => {
      const created = await this.repo.createProject(tx, {
        organizationId: auth.organizationId,
        name: input.name,
        key: input.key,
        description: input.description,
        ownerUserId: auth.userId,
        dueDate: input.dueDate,
      });
      await this.repo.insertAuditEvent(tx, {
        organizationId: auth.organizationId,
        actorUserId: auth.userId,
        actorRole: auth.role,
        action: "project.created",
        resourceType: "project",
        resourceId: created.id,
        summary: `Created project ${created.name} (${created.key})`,
        requestId,
      });
      return created;
    });

    this.eventBus.publish({
      id: crypto.randomUUID(),
      organizationId: auth.organizationId,
      type: "project.created",
      resourceId: project.id,
      summary: `Project ${project.key} created`,
      timestamp: new Date().toISOString(),
    });

    return project;
  }

  async listMilestones(organizationId: string, projectId: string) {
    await this.getProject(projectId, organizationId);
    return this.repo.listMilestones(organizationId, projectId);
  }

  async createMilestone(
    organizationId: string,
    projectId: string,
    input: { title: string; dueDate: string },
    auth: AuthContext,
    requestId: string,
  ) {
    await this.getProject(projectId, organizationId);
    return this.db.transaction(async (tx) => {
      const milestone = await this.repo.createMilestone(tx, {
        organizationId,
        projectId,
        title: input.title,
        dueDate: input.dueDate,
      });
      await this.repo.insertAuditEvent(tx, {
        organizationId,
        actorUserId: auth.userId,
        actorRole: auth.role,
        action: "milestone.created",
        resourceType: "milestone",
        resourceId: milestone.id,
        summary: `Added milestone "${milestone.title}"`,
        requestId,
      });
      return milestone;
    });
  }

  listTasks(
    organizationId: string,
    page: number,
    limit: number,
    projectId?: string,
    status?: string,
  ) {
    return this.repo.listTasks(organizationId, page, limit, projectId, status);
  }

  async createTask(
    input: {
      projectId: string;
      milestoneId?: string;
      parentTaskId?: string;
      title: string;
      description: string;
      priority: string;
      assigneeUserId?: string;
      dueDate: string;
    },
    auth: AuthContext,
    requestId: string,
  ) {
    await this.getProject(input.projectId, auth.organizationId);

    const task = await this.db.transaction(async (tx) => {
      const created = await this.repo.createTask(tx, {
        organizationId: auth.organizationId,
        ...input,
      });
      await this.repo.insertAuditEvent(tx, {
        organizationId: auth.organizationId,
        actorUserId: auth.userId,
        actorRole: auth.role,
        action: "task.created",
        resourceType: "task",
        resourceId: created.id,
        summary: `Created task "${created.title}"`,
        requestId,
      });
      return created;
    });

    this.eventBus.publish({
      id: crypto.randomUUID(),
      organizationId: auth.organizationId,
      type: "task.created",
      resourceId: task.id,
      summary: `Task "${task.title}" created`,
      timestamp: new Date().toISOString(),
    });

    return task;
  }

  async updateTask(
    taskId: string,
    input: {
      status?: string;
      priority?: string;
      title?: string;
      expectedVersion: number;
    },
    auth: AuthContext,
    requestId: string,
  ) {
    const updated = await this.db.transaction(async (tx) => {
      const existing = await this.repo.findTaskById(
        taskId,
        auth.organizationId,
      );
      if (!existing) {
        throw new AppError(404, "TASK_NOT_FOUND", "Task not found.");
      }

      const next = await this.repo.updateTaskOptimistic(tx, {
        taskId,
        organizationId: auth.organizationId,
        expectedVersion: input.expectedVersion,
        status: input.status,
        priority: input.priority,
        title: input.title,
      });

      if (!next) {
        throw new AppError(
          409,
          "VERSION_CONFLICT",
          "Task was modified concurrently. Refresh and retry with the latest version.",
        );
      }

      await this.repo.insertAuditEvent(tx, {
        organizationId: auth.organizationId,
        actorUserId: auth.userId,
        actorRole: auth.role,
        action: "task.updated",
        resourceType: "task",
        resourceId: next.id,
        summary: `Updated task "${next.title}" to status=${next.status} (v${next.version})`,
        requestId,
      });

      return next;
    });

    this.eventBus.publish({
      id: crypto.randomUUID(),
      organizationId: auth.organizationId,
      type: "task.updated",
      resourceId: updated.id,
      summary: `Task "${updated.title}" -> ${updated.status}`,
      timestamp: new Date().toISOString(),
    });

    await this.queue.enqueueNotification({
      idempotencyKey: `task-update:${updated.id}:v${updated.version}`,
      organizationId: auth.organizationId,
      recipientEmail: auth.email,
      subject: `Task updated: ${updated.title}`,
      body: `Status is now ${updated.status}`,
    });

    return updated;
  }

  async listComments(organizationId: string, taskId: string) {
    const task = await this.repo.findTaskById(taskId, organizationId);
    if (!task) {
      throw new AppError(404, "TASK_NOT_FOUND", "Task not found.");
    }
    return this.repo.listComments(organizationId, taskId);
  }

  async createComment(
    organizationId: string,
    taskId: string,
    body: string,
    auth: AuthContext,
    requestId: string,
  ) {
    const task = await this.repo.findTaskById(taskId, organizationId);
    if (!task) {
      throw new AppError(404, "TASK_NOT_FOUND", "Task not found.");
    }

    const comment = await this.db.transaction(async (tx) => {
      const created = await this.repo.createComment(tx, {
        organizationId,
        taskId,
        authorUserId: auth.userId,
        body,
      });
      await this.repo.insertAuditEvent(tx, {
        organizationId,
        actorUserId: auth.userId,
        actorRole: auth.role,
        action: "comment.created",
        resourceType: "comment",
        resourceId: created.id,
        summary: `Commented on task "${task.title}"`,
        requestId,
      });
      return created;
    });

    this.eventBus.publish({
      id: crypto.randomUUID(),
      organizationId,
      type: "comment.created",
      resourceId: comment.id,
      summary: `New comment on "${task.title}"`,
      timestamp: new Date().toISOString(),
    });

    return comment;
  }

  listAuditEvents(organizationId: string, page: number, limit: number) {
    return this.repo.listAuditEvents(organizationId, page, limit);
  }
}
