import crypto from "node:crypto";
import type { DbClient, DbPool } from "../db/connection.js";
import type { PaginatedResult } from "../types/api.js";

export interface OrganizationRow {
  id: string;
  name: string;
  slug: string;
  plan: string;
  created_at: string;
}

export interface ProjectRow {
  id: string;
  organization_id: string;
  name: string;
  key: string;
  description: string;
  status: string;
  owner_user_id: string;
  due_date: string;
  version: number;
  created_at: string;
  updated_at: string;
}

export interface TaskRow {
  id: string;
  organization_id: string;
  project_id: string;
  milestone_id: string | null;
  parent_task_id: string | null;
  title: string;
  description: string;
  status: string;
  priority: string;
  assignee_user_id: string | null;
  due_date: string;
  version: number;
  created_at: string;
  updated_at: string;
}

export interface CommentRow {
  id: string;
  organization_id: string;
  task_id: string;
  author_user_id: string;
  body: string;
  created_at: string;
}

export interface AuditEventRow {
  id: string;
  organization_id: string;
  actor_user_id: string | null;
  actor_role: string;
  action: string;
  resource_type: string;
  resource_id: string;
  summary: string;
  request_id: string;
  created_at: string;
}

export class WorkspaceRepository {
  constructor(private readonly db: DbPool) {}

  async listOrganizations(
    page: number,
    limit: number,
  ): Promise<PaginatedResult<OrganizationRow>> {
    const offset = (page - 1) * limit;
    const countRes = await this.db.query<{ total: string }>(
      "SELECT COUNT(*)::text AS total FROM organizations",
    );
    const total = Number(countRes.rows[0]?.total ?? 0);
    const itemsRes = await this.db.query<OrganizationRow>(
      `SELECT id, name, slug, plan, created_at
       FROM organizations
       ORDER BY created_at DESC
       LIMIT $1 OFFSET $2`,
      [limit, offset],
    );
    return {
      items: itemsRes.rows,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  }

  async createOrganization(
    tx: DbClient,
    input: { id: string; name: string; slug: string; plan: string },
  ): Promise<OrganizationRow> {
    const res = await tx.query<OrganizationRow>(
      `INSERT INTO organizations (id, name, slug, plan)
       VALUES ($1, $2, $3, $4)
       RETURNING id, name, slug, plan, created_at`,
      [input.id, input.name, input.slug, input.plan],
    );
    return res.rows[0]!;
  }

  async listTeams(organizationId: string) {
    const res = await this.db.query<{
      id: string;
      organization_id: string;
      name: string;
      created_at: string;
    }>(
      `SELECT id, organization_id, name, created_at
       FROM teams
       WHERE organization_id = $1
       ORDER BY created_at DESC`,
      [organizationId],
    );
    return res.rows;
  }

  async createTeam(tx: DbClient, organizationId: string, name: string) {
    const id = `team_${crypto.randomUUID().slice(0, 8)}`;
    const res = await tx.query<{
      id: string;
      organization_id: string;
      name: string;
      created_at: string;
    }>(
      `INSERT INTO teams (id, organization_id, name)
       VALUES ($1, $2, $3)
       RETURNING id, organization_id, name, created_at`,
      [id, organizationId, name],
    );
    return res.rows[0]!;
  }

  async listInvitations(organizationId: string) {
    const res = await this.db.query<{
      id: string;
      organization_id: string;
      email: string;
      role: string;
      status: string;
      created_at: string;
    }>(
      `SELECT id, organization_id, email, role, status, created_at
       FROM invitations
       WHERE organization_id = $1
       ORDER BY created_at DESC`,
      [organizationId],
    );
    return res.rows;
  }

  async createInvitation(
    tx: DbClient,
    input: {
      organizationId: string;
      email: string;
      role: string;
      tokenHash: string;
      invitedByUserId: string;
      expiresAt: string;
    },
  ) {
    const id = `inv_${crypto.randomUUID().slice(0, 8)}`;
    const res = await tx.query<{
      id: string;
      organization_id: string;
      email: string;
      role: string;
      status: string;
      created_at: string;
    }>(
      `INSERT INTO invitations (id, organization_id, email, role, token_hash, status, invited_by_user_id, expires_at)
       VALUES ($1, $2, $3, $4, $5, 'pending', $6, $7)
       RETURNING id, organization_id, email, role, status, created_at`,
      [
        id,
        input.organizationId,
        input.email.toLowerCase(),
        input.role,
        input.tokenHash,
        input.invitedByUserId,
        input.expiresAt,
      ],
    );
    return res.rows[0]!;
  }

  async listProjects(
    organizationId: string,
    page: number,
    limit: number,
    status?: string,
  ): Promise<PaginatedResult<ProjectRow>> {
    const offset = (page - 1) * limit;
    const params: unknown[] = [organizationId];
    let where = "WHERE organization_id = $1";
    if (status) {
      params.push(status);
      where += ` AND status = $${params.length}`;
    }

    const countRes = await this.db.query<{ total: string }>(
      `SELECT COUNT(*)::text AS total FROM projects ${where}`,
      params,
    );
    const total = Number(countRes.rows[0]?.total ?? 0);

    const listParams = [...params, limit, offset];
    const res = await this.db.query<ProjectRow>(
      `SELECT id, organization_id, name, key, description, status, owner_user_id, due_date, version, created_at, updated_at
       FROM projects ${where}
       ORDER BY created_at DESC
       LIMIT $${listParams.length - 1} OFFSET $${listParams.length}`,
      listParams,
    );

    return {
      items: res.rows,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  }

  async findProjectById(
    projectId: string,
    organizationId: string,
  ): Promise<ProjectRow | null> {
    const res = await this.db.query<ProjectRow>(
      `SELECT id, organization_id, name, key, description, status, owner_user_id, due_date, version, created_at, updated_at
       FROM projects
       WHERE id = $1 AND organization_id = $2`,
      [projectId, organizationId],
    );
    return res.rows[0] ?? null;
  }

  async createProject(
    tx: DbClient,
    input: {
      organizationId: string;
      name: string;
      key: string;
      description: string;
      ownerUserId: string;
      dueDate: string;
    },
  ): Promise<ProjectRow> {
    const id = `prj_${crypto.randomUUID().slice(0, 8)}`;
    const res = await tx.query<ProjectRow>(
      `INSERT INTO projects (id, organization_id, name, key, description, status, owner_user_id, due_date, version)
       VALUES ($1, $2, $3, $4, $5, 'planning', $6, $7, 1)
       RETURNING id, organization_id, name, key, description, status, owner_user_id, due_date, version, created_at, updated_at`,
      [
        id,
        input.organizationId,
        input.name,
        input.key.toUpperCase(),
        input.description,
        input.ownerUserId,
        input.dueDate,
      ],
    );
    return res.rows[0]!;
  }

  async listMilestones(organizationId: string, projectId: string) {
    const res = await this.db.query<{
      id: string;
      organization_id: string;
      project_id: string;
      title: string;
      due_date: string;
      status: string;
      created_at: string;
    }>(
      `SELECT id, organization_id, project_id, title, due_date, status, created_at
       FROM milestones
       WHERE organization_id = $1 AND project_id = $2
       ORDER BY due_date ASC`,
      [organizationId, projectId],
    );
    return res.rows;
  }

  async createMilestone(
    tx: DbClient,
    input: {
      organizationId: string;
      projectId: string;
      title: string;
      dueDate: string;
    },
  ) {
    const id = `mil_${crypto.randomUUID().slice(0, 8)}`;
    const res = await tx.query<{
      id: string;
      organization_id: string;
      project_id: string;
      title: string;
      due_date: string;
      status: string;
      created_at: string;
    }>(
      `INSERT INTO milestones (id, organization_id, project_id, title, due_date, status)
       VALUES ($1, $2, $3, $4, $5, 'planned')
       RETURNING id, organization_id, project_id, title, due_date, status, created_at`,
      [id, input.organizationId, input.projectId, input.title, input.dueDate],
    );
    return res.rows[0]!;
  }

  async listTasks(
    organizationId: string,
    page: number,
    limit: number,
    projectId?: string,
    status?: string,
  ): Promise<PaginatedResult<TaskRow>> {
    const offset = (page - 1) * limit;
    const params: unknown[] = [organizationId];
    let where = "WHERE organization_id = $1";
    if (projectId) {
      params.push(projectId);
      where += ` AND project_id = $${params.length}`;
    }
    if (status) {
      params.push(status);
      where += ` AND status = $${params.length}`;
    }

    const countRes = await this.db.query<{ total: string }>(
      `SELECT COUNT(*)::text AS total FROM tasks ${where}`,
      params,
    );
    const total = Number(countRes.rows[0]?.total ?? 0);

    const listParams = [...params, limit, offset];
    const res = await this.db.query<TaskRow>(
      `SELECT id, organization_id, project_id, milestone_id, parent_task_id, title, description, status, priority, assignee_user_id, due_date, version, created_at, updated_at
       FROM tasks ${where}
       ORDER BY created_at DESC
       LIMIT $${listParams.length - 1} OFFSET $${listParams.length}`,
      listParams,
    );

    return {
      items: res.rows,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  }

  async findTaskById(
    taskId: string,
    organizationId: string,
  ): Promise<TaskRow | null> {
    const res = await this.db.query<TaskRow>(
      `SELECT id, organization_id, project_id, milestone_id, parent_task_id, title, description, status, priority, assignee_user_id, due_date, version, created_at, updated_at
       FROM tasks
       WHERE id = $1 AND organization_id = $2`,
      [taskId, organizationId],
    );
    return res.rows[0] ?? null;
  }

  async createTask(
    tx: DbClient,
    input: {
      organizationId: string;
      projectId: string;
      milestoneId?: string;
      parentTaskId?: string;
      title: string;
      description: string;
      priority: string;
      assigneeUserId?: string;
      dueDate: string;
    },
  ): Promise<TaskRow> {
    const id = `tsk_${crypto.randomUUID().slice(0, 8)}`;
    const res = await tx.query<TaskRow>(
      `INSERT INTO tasks (id, organization_id, project_id, milestone_id, parent_task_id, title, description, status, priority, assignee_user_id, due_date, version)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'todo', $8, $9, $10, 1)
       RETURNING id, organization_id, project_id, milestone_id, parent_task_id, title, description, status, priority, assignee_user_id, due_date, version, created_at, updated_at`,
      [
        id,
        input.organizationId,
        input.projectId,
        input.milestoneId ?? null,
        input.parentTaskId ?? null,
        input.title,
        input.description,
        input.priority,
        input.assigneeUserId ?? null,
        input.dueDate,
      ],
    );
    return res.rows[0]!;
  }

  async updateTaskOptimistic(
    tx: DbClient,
    input: {
      taskId: string;
      organizationId: string;
      expectedVersion: number;
      status?: string;
      priority?: string;
      title?: string;
    },
  ): Promise<TaskRow | null> {
    const res = await tx.query<TaskRow>(
      `UPDATE tasks
       SET status = COALESCE($1, status),
           priority = COALESCE($2, priority),
           title = COALESCE($3, title),
           version = version + 1,
           updated_at = NOW()
       WHERE id = $4 AND organization_id = $5 AND version = $6
       RETURNING id, organization_id, project_id, milestone_id, parent_task_id, title, description, status, priority, assignee_user_id, due_date, version, created_at, updated_at`,
      [
        input.status ?? null,
        input.priority ?? null,
        input.title ?? null,
        input.taskId,
        input.organizationId,
        input.expectedVersion,
      ],
    );
    return res.rows[0] ?? null;
  }

  async listComments(organizationId: string, taskId: string): Promise<CommentRow[]> {
    const res = await this.db.query<CommentRow>(
      `SELECT id, organization_id, task_id, author_user_id, body, created_at
       FROM comments
       WHERE organization_id = $1 AND task_id = $2
       ORDER BY created_at ASC`,
      [organizationId, taskId],
    );
    return res.rows;
  }

  async createComment(
    tx: DbClient,
    input: {
      organizationId: string;
      taskId: string;
      authorUserId: string;
      body: string;
    },
  ): Promise<CommentRow> {
    const id = `cmt_${crypto.randomUUID().slice(0, 8)}`;
    const res = await tx.query<CommentRow>(
      `INSERT INTO comments (id, organization_id, task_id, author_user_id, body)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, organization_id, task_id, author_user_id, body, created_at`,
      [id, input.organizationId, input.taskId, input.authorUserId, input.body],
    );
    return res.rows[0]!;
  }

  async insertAuditEvent(
    tx: DbClient,
    input: {
      organizationId: string;
      actorUserId: string | null;
      actorRole: string;
      action: string;
      resourceType: string;
      resourceId: string;
      summary: string;
      requestId: string;
    },
  ): Promise<AuditEventRow> {
    const id = `aud_${crypto.randomUUID().slice(0, 8)}`;
    const res = await tx.query<AuditEventRow>(
      `INSERT INTO audit_events (id, organization_id, actor_user_id, actor_role, action, resource_type, resource_id, summary, request_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING id, organization_id, actor_user_id, actor_role, action, resource_type, resource_id, summary, request_id, created_at`,
      [
        id,
        input.organizationId,
        input.actorUserId,
        input.actorRole,
        input.action,
        input.resourceType,
        input.resourceId,
        input.summary,
        input.requestId,
      ],
    );
    return res.rows[0]!;
  }

  async listAuditEvents(
    organizationId: string,
    page: number,
    limit: number,
  ): Promise<PaginatedResult<AuditEventRow>> {
    const offset = (page - 1) * limit;
    const countRes = await this.db.query<{ total: string }>(
      "SELECT COUNT(*)::text AS total FROM audit_events WHERE organization_id = $1",
      [organizationId],
    );
    const total = Number(countRes.rows[0]?.total ?? 0);
    const res = await this.db.query<AuditEventRow>(
      `SELECT id, organization_id, actor_user_id, actor_role, action, resource_type, resource_id, summary, request_id, created_at
       FROM audit_events
       WHERE organization_id = $1
       ORDER BY created_at DESC
       LIMIT $2 OFFSET $3`,
      [organizationId, limit, offset],
    );
    return {
      items: res.rows,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  }
}
