import type { NextFunction, Request, Response } from "express";
import type { AuthenticatedRequest } from "../middleware/auth.js";
import type { AuthService } from "../services/authService.js";

export class AuthController {
  constructor(private readonly authService: AuthService) {}

  login = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { email, password } = req.body as {
        email: string;
        password: string;
      };
      const result = await this.authService.login(email, password);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  };

  refresh = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { refreshToken } = req.body as { refreshToken: string };
      const result = await this.authService.rotateRefreshToken(refreshToken);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  };

  logout = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ) => {
    try {
      const refreshToken =
        typeof req.body?.refreshToken === "string"
          ? req.body.refreshToken
          : undefined;
      await this.authService.logout(req.auth!, refreshToken);
      res.status(200).json({ ok: true });
    } catch (err) {
      next(err);
    }
  };

  me = (req: AuthenticatedRequest, res: Response) => {
    res.status(200).json({ user: req.auth });
  };
}
