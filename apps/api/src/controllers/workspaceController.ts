import type { NextFunction, Request, Response } from "express";
import type { AuthenticatedRequest } from "../middleware/auth.js";
import type { IntegrationService } from "../services/integrationService.js";
import type { JobQueueManager, RealtimeEventBus } from "../services/queueService.js";
import type { WorkspaceService } from "../services/workspaceService.js";

function reqId(res: Response): string {
  return typeof res.locals.requestId === "string"
    ? res.locals.requestId
    : "unknown";
}

function queryPagination(res: Response) {
  const q = (res.locals.validatedQuery ?? {}) as {
    page?: number;
    limit?: number;
    status?: string;
  };
  return {
    page: q.page ?? 1,
    limit: q.limit ?? 20,
    status: q.status,
  };
}

export class WorkspaceController {
  constructor(
    private readonly service: WorkspaceService,
    private readonly integrations: IntegrationService,
    private readonly queue: JobQueueManager,
    private readonly eventBus: RealtimeEventBus,
  ) {}

  listOrganizations = async (
    _req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ) => {
    try {
      const { page, limit } = queryPagination(res);
      const data = await this.service.listOrganizations(page, limit);
      res.status(200).json(data);
    } catch (err) {
      next(err);
    }
  };

  createOrganization = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ) => {
    try {
      const org = await this.service.createOrganization(
        req.body,
        req.auth!,
        reqId(res),
      );
      res.status(201).json({ organization: org });
    } catch (err) {
      next(err);
    }
  };

  listTeams = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ) => {
    try {
      const teams = await this.service.listTeams(req.auth!.organizationId);
      res.status(200).json({ items: teams });
    } catch (err) {
      next(err);
    }
  };

  createTeam = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ) => {
    try {
      const team = await this.service.createTeam(
        req.auth!.organizationId,
        req.body.name,
        req.auth!,
        reqId(res),
      );
      res.status(201).json({ team });
    } catch (err) {
      next(err);
    }
  };

  listInvitations = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ) => {
    try {
      const items = await this.service.listInvitations(req.auth!.organizationId);
      res.status(200).json({ items });
    } catch (err) {
      next(err);
    }
  };

  createInvitation = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ) => {
    try {
      const invitation = await this.service.inviteMember(
        req.body,
        req.auth!,
        reqId(res),
      );
      res.status(201).json({ invitation });
    } catch (err) {
      next(err);
    }
  };

  listProjects = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ) => {
    try {
      const { page, limit, status } = queryPagination(res);
      const data = await this.service.listProjects(
        req.auth!.organizationId,
        page,
        limit,
        status,
      );
      res.status(200).json(data);
    } catch (err) {
      next(err);
    }
  };

  getProject = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ) => {
    try {
      const project = await this.service.getProject(
        String(req.params.projectId),
        req.auth!.organizationId,
      );
      res.status(200).json({ project });
    } catch (err) {
      next(err);
    }
  };

  createProject = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ) => {
    try {
      const project = await this.service.createProject(
        req.body,
        req.auth!,
        reqId(res),
      );
      res.status(201).json({ project });
    } catch (err) {
      next(err);
    }
  };

  listMilestones = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ) => {
    try {
      const items = await this.service.listMilestones(
        req.auth!.organizationId,
        String(req.params.projectId),
      );
      res.status(200).json({ items });
    } catch (err) {
      next(err);
    }
  };

  createMilestone = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ) => {
    try {
      const milestone = await this.service.createMilestone(
        req.auth!.organizationId,
        String(req.params.projectId),
        req.body,
        req.auth!,
        reqId(res),
      );
      res.status(201).json({ milestone });
    } catch (err) {
      next(err);
    }
  };

  listTasks = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ) => {
    try {
      const { page, limit, status } = queryPagination(res);
      const projectId =
        typeof req.query.projectId === "string"
          ? req.query.projectId
          : undefined;
      const data = await this.service.listTasks(
        req.auth!.organizationId,
        page,
        limit,
        projectId,
        status,
      );
      res.status(200).json(data);
    } catch (err) {
      next(err);
    }
  };

  createTask = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ) => {
    try {
      const task = await this.service.createTask(
        req.body,
        req.auth!,
        reqId(res),
      );
      res.status(201).json({ task });
    } catch (err) {
      next(err);
    }
  };

  updateTask = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ) => {
    try {
      const task = await this.service.updateTask(
        String(req.params.taskId),
        req.body,
        req.auth!,
        reqId(res),
      );
      res.status(200).json({ task });
    } catch (err) {
      next(err);
    }
  };

  listComments = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ) => {
    try {
      const items = await this.service.listComments(
        req.auth!.organizationId,
        String(req.params.taskId),
      );
      res.status(200).json({ items });
    } catch (err) {
      next(err);
    }
  };

  createComment = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ) => {
    try {
      const comment = await this.service.createComment(
        req.auth!.organizationId,
        String(req.params.taskId),
        req.body.body,
        req.auth!,
        reqId(res),
      );
      res.status(201).json({ comment });
    } catch (err) {
      next(err);
    }
  };

  listAuditEvents = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ) => {
    try {
      const { page, limit } = queryPagination(res);
      const data = await this.service.listAuditEvents(
        req.auth!.organizationId,
        page,
        limit,
      );
      res.status(200).json(data);
    } catch (err) {
      next(err);
    }
  };

  presignAttachment = (req: AuthenticatedRequest, res: Response) => {
    const fileName = String(req.body?.fileName ?? "upload.bin");
    const contentType = String(
      req.body?.contentType ?? "application/octet-stream",
    );
    const contract = this.integrations.createPresignedUploadContract({
      organizationId: req.auth!.organizationId,
      taskId: String(req.params.taskId),
      fileName,
      contentType,
    });
    res.status(200).json(contract);
  };

  ingestWebhook = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const rawBody = JSON.stringify(req.body);
      const result = await this.integrations.processVerifiedWebhook({
        provider: String(req.params.provider),
        rawBody,
        signatureHeader: req.header("x-worksphere-signature"),
        eventId: req.body.eventId,
        type: req.body.type,
        organizationId: req.body.organizationId,
        payload: req.body.payload,
      });
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  };

  streamEvents = (req: AuthenticatedRequest, res: Response) => {
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.write(`event: connected\ndata: ${JSON.stringify({ organizationId: req.auth!.organizationId })}\n\n`);

    const unsubscribe = this.eventBus.subscribe(
      req.auth!.organizationId,
      (event) => {
        res.write(`event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`);
      },
    );

    req.on("close", () => {
      unsubscribe();
      res.end();
    });
  };

  listFailedJobs = async (
    _req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ) => {
    try {
      const jobs = await this.queue.listDeadLetterJobs();
      res.status(200).json({ items: jobs });
    } catch (err) {
      next(err);
    }
  };

  recoverFailedJob = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ) => {
    try {
      const ok = await this.queue.recoverDeadLetterJob(String(req.params.jobId));
      res.status(ok ? 200 : 404).json({ recovered: ok });
    } catch (err) {
      next(err);
    }
  };
}
