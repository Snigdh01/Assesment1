import cors from "cors";
import express from "express";
import helmet from "helmet";
import swaggerUi from "swagger-ui-express";
import { AuthController } from "./controllers/authController.js";
import { WorkspaceController } from "./controllers/workspaceController.js";
import type { DbPool } from "./db/connection.js";
import { openApiDocument } from "./docs/openapi.js";
import { errorHandlerMiddleware } from "./middleware/errorHandler.js";
import {
  getMetricsSnapshot,
  requestContextMiddleware,
} from "./middleware/requestContext.js";
import { createV1Router } from "./routes/v1Router.js";
import { AuthService } from "./services/authService.js";
import { IntegrationService } from "./services/integrationService.js";
import {
  JobQueueManager,
  RealtimeEventBus,
  type JobHandler,
} from "./services/queueService.js";
import { WorkspaceService } from "./services/workspaceService.js";

export interface AppDependencies {
  db: DbPool;
  jobHandler?: JobHandler;
}

export function createApp(deps: AppDependencies) {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: process.env.CORS_ORIGIN ?? "http://localhost:3000",
      credentials: true,
    }),
  );
  app.use(express.json({ limit: "1mb" }));
  app.use(requestContextMiddleware);

  const eventBus = new RealtimeEventBus();
  const queue = new JobQueueManager(deps.db, deps.jobHandler);
  const authService = new AuthService(deps.db);
  const integrationService = new IntegrationService(deps.db);
  const workspaceService = new WorkspaceService(deps.db, eventBus, queue);

  const authController = new AuthController(authService);
  const workspaceController = new WorkspaceController(
    workspaceService,
    integrationService,
    queue,
    eventBus,
  );

  app.get("/health", (_req, res) => {
    res.status(200).json({ status: "ok", service: "@worksphere/api" });
  });

  app.get("/ready", async (_req, res) => {
    try {
      await deps.db.query("SELECT 1");
      res.status(200).json({ status: "ready", database: "connected" });
    } catch {
      res.status(503).json({ status: "not_ready", database: "unavailable" });
    }
  });

  app.get("/metrics", (_req, res) => {
    res.status(200).json(getMetricsSnapshot());
  });

  app.get("/api/openapi.json", (_req, res) => {
    res.status(200).json(openApiDocument);
  });
  app.use("/api/docs", swaggerUi.serve, swaggerUi.setup(openApiDocument));

  app.use(
    "/api/v1",
    createV1Router({
      authController,
      workspaceController,
      blocklist: authService.blocklist,
    }),
  );

  app.use(errorHandlerMiddleware);

  return { app, queue, eventBus, authService };
}
