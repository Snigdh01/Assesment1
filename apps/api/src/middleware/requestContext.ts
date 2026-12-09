import crypto from "node:crypto";
import type { NextFunction, Request, Response } from "express";

export interface RequestMetrics {
  totalRequests: number;
  statusCounts: Record<string, number>;
}

const metrics: RequestMetrics = {
  totalRequests: 0,
  statusCounts: {},
};

export function getMetricsSnapshot(): RequestMetrics {
  return {
    totalRequests: metrics.totalRequests,
    statusCounts: { ...metrics.statusCounts },
  };
}

export function requestContextMiddleware(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const incomingId = req.header("x-request-id");
  const requestId =
    incomingId && incomingId.trim().length > 0
      ? incomingId.trim()
      : crypto.randomUUID();
  const startedAt = Date.now();

  res.locals.requestId = requestId;
  res.setHeader("x-request-id", requestId);

  res.on("finish", () => {
    const durationMs = Date.now() - startedAt;
    metrics.totalRequests += 1;
    const statusKey = String(res.statusCode);
    metrics.statusCounts[statusKey] =
      (metrics.statusCounts[statusKey] ?? 0) + 1;

    if (process.env.NODE_ENV !== "test") {
      console.log(
        JSON.stringify({
          level: "info",
          event: "http.request",
          requestId,
          method: req.method,
          path: req.originalUrl,
          status: res.statusCode,
          durationMs,
        }),
      );
    }
  });

  next();
}
