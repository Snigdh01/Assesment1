import type { NextFunction, Request, Response } from "express";
import { AppError } from "./errorHandler.js";

interface WindowBucket {
  count: number;
  resetAt: number;
}

export function createRateLimiter(options: {
  windowMs: number;
  maxRequests: number;
}) {
  const buckets = new Map<string, WindowBucket>();

  return (req: Request, res: Response, next: NextFunction): void => {
    const key = req.ip ?? "unknown";
    const now = Date.now();
    const existing = buckets.get(key);

    if (!existing || existing.resetAt <= now) {
      buckets.set(key, { count: 1, resetAt: now + options.windowMs });
      res.setHeader("X-RateLimit-Limit", String(options.maxRequests));
      res.setHeader(
        "X-RateLimit-Remaining",
        String(Math.max(0, options.maxRequests - 1)),
      );
      next();
      return;
    }

    existing.count += 1;
    const remaining = Math.max(0, options.maxRequests - existing.count);
    res.setHeader("X-RateLimit-Limit", String(options.maxRequests));
    res.setHeader("X-RateLimit-Remaining", String(remaining));

    if (existing.count > options.maxRequests) {
      next(
        new AppError(
          429,
          "RATE_LIMIT_EXCEEDED",
          "Too many requests. Please retry after the rate-limit window resets.",
        ),
      );
      return;
    }

    next();
  };
}
