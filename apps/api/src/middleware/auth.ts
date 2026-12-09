import type { NextFunction, Request, Response } from "express";
import { AppError } from "./errorHandler.js";
import { verifyAccessToken, type TokenBlocklist } from "../services/authService.js";
import type { AuthContext, UserRole } from "../types/api.js";

export interface AuthenticatedRequest extends Request {
  auth?: AuthContext & { exp: number };
}

export function requireAuth(blocklist: TokenBlocklist) {
  return (
    req: AuthenticatedRequest,
    _res: Response,
    next: NextFunction,
  ): void => {
    const header = req.header("authorization");
    if (!header || !header.startsWith("Bearer ")) {
      next(
        new AppError(
          401,
          "UNAUTHORIZED",
          "Bearer access token is required.",
        ),
      );
      return;
    }

    const token = header.slice("Bearer ".length).trim();
    try {
      req.auth = verifyAccessToken(token, blocklist);
      next();
    } catch (err) {
      next(err);
    }
  };
}

export function requireRole(allowedRoles: UserRole[]) {
  return (
    req: AuthenticatedRequest,
    _res: Response,
    next: NextFunction,
  ): void => {
    if (!req.auth) {
      next(new AppError(401, "UNAUTHORIZED", "Authentication required."));
      return;
    }

    if (!allowedRoles.includes(req.auth.role)) {
      next(
        new AppError(
          403,
          "FORBIDDEN",
          "Your role is not authorized to perform this action.",
        ),
      );
      return;
    }

    next();
  };
}
