import crypto from "node:crypto";
import jwt from "jsonwebtoken";
import type { DbPool } from "../db/connection.js";
import { verifyPassword } from "../db/seed.js";
import { AppError } from "../middleware/errorHandler.js";
import type { AuthContext, UserRole } from "../types/api.js";

const ACCESS_TTL_SECONDS = 15 * 60; // Short-lived 15-minute access token
const REFRESH_TTL_DAYS = 7;

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
  expiresInSeconds: number;
  user: {
    id: string;
    email: string;
    fullName: string;
    organizationId: string;
    role: UserRole;
  };
}

export class TokenBlocklist {
  private readonly revokedJtis = new Map<string, number>();

  revoke(jti: string, expUnixSeconds: number): void {
    this.revokedJtis.set(jti, expUnixSeconds);
  }

  isRevoked(jti: string): boolean {
    const exp = this.revokedJtis.get(jti);
    if (!exp) return false;
    if (exp < Math.floor(Date.now() / 1000)) {
      this.revokedJtis.delete(jti);
      return false;
    }
    return true;
  }
}

function getAccessSecret(): string {
  const secret = process.env.JWT_ACCESS_SECRET;
  if (secret && secret.length >= 16) return secret;
  if (process.env.NODE_ENV === "production") {
    throw new Error("JWT_ACCESS_SECRET must be set in production.");
  }
  return "worksphere-dev-access-secret-minimum-32-bytes";
}

function hashOpaqueToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

function issueAccessToken(user: {
  id: string;
  email: string;
  fullName: string;
  organizationId: string;
  role: UserRole;
  isPlatformAdmin: boolean;
}): string {
  const jti = crypto.randomUUID();
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
      fullName: user.fullName,
      orgId: user.organizationId,
      role: user.role,
      isPlatformAdmin: user.isPlatformAdmin,
      jti,
    },
    getAccessSecret(),
    { expiresIn: ACCESS_TTL_SECONDS },
  );
}

export function verifyAccessToken(
  token: string,
  blocklist: TokenBlocklist,
): AuthContext & { exp: number } {
  let decoded: jwt.JwtPayload;
  try {
    const result = jwt.verify(token, getAccessSecret());
    if (typeof result === "string") {
      throw new AppError(401, "INVALID_TOKEN", "Invalid access token.");
    }
    decoded = result;
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw new AppError(
      401,
      "INVALID_TOKEN",
      "Access token is invalid or expired.",
    );
  }

  const jti = String(decoded.jti ?? "");
  if (!jti || blocklist.isRevoked(jti)) {
    throw new AppError(
      401,
      "TOKEN_REVOKED",
      "Access token has been revoked.",
    );
  }

  return {
    userId: String(decoded.sub),
    email: String(decoded.email),
    fullName: String(decoded.fullName),
    organizationId: String(decoded.orgId),
    role: decoded.role as UserRole,
    isPlatformAdmin: Boolean(decoded.isPlatformAdmin),
    tokenId: jti,
    exp: Number(decoded.exp ?? 0),
  };
}

export class AuthService {
  constructor(
    private readonly db: DbPool,
    public readonly blocklist = new TokenBlocklist(),
  ) {}

  async login(email: string, password: string): Promise<TokenPair> {
    const res = await this.db.query<{
      id: string;
      email: string;
      full_name: string;
      password_hash: string;
      is_platform_admin: boolean;
      organization_id: string;
      role: UserRole;
    }>(
      `SELECT u.id, u.email, u.full_name, u.password_hash, u.is_platform_admin,
              m.organization_id, m.role
       FROM users u
       JOIN memberships m ON m.user_id = u.id
       WHERE LOWER(u.email) = LOWER($1)
       LIMIT 1`,
      [email.trim()],
    );

    const row = res.rows[0];
    if (!row || !verifyPassword(password, row.password_hash)) {
      throw new AppError(
        401,
        "INVALID_CREDENTIALS",
        "Invalid email or password.",
      );
    }

    const rawRefresh = crypto.randomBytes(32).toString("base64url");
    const refreshId = `rt_${crypto.randomUUID()}`;
    const familyId = `fam_${crypto.randomUUID()}`;
    const expiresAt = new Date(
      Date.now() + REFRESH_TTL_DAYS * 24 * 60 * 60 * 1000,
    ).toISOString();

    await this.db.query(
      `INSERT INTO refresh_tokens (id, user_id, organization_id, token_hash, family_id, expires_at)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [
        refreshId,
        row.id,
        row.organization_id,
        hashOpaqueToken(rawRefresh),
        familyId,
        expiresAt,
      ],
    );

    const accessToken = issueAccessToken({
      id: row.id,
      email: row.email,
      fullName: row.full_name,
      organizationId: row.organization_id,
      role: row.role,
      isPlatformAdmin: row.is_platform_admin,
    });

    return {
      accessToken,
      refreshToken: rawRefresh,
      expiresInSeconds: ACCESS_TTL_SECONDS,
      user: {
        id: row.id,
        email: row.email,
        fullName: row.full_name,
        organizationId: row.organization_id,
        role: row.role,
      },
    };
  }

  async rotateRefreshToken(rawRefreshToken: string): Promise<TokenPair> {
    const incomingHash = hashOpaqueToken(rawRefreshToken);

    return this.db.transaction(async (tx) => {
      const tokenRes = await tx.query<{
        id: string;
        user_id: string;
        organization_id: string;
        family_id: string;
        revoked_at: string | null;
        expires_at: string;
      }>(
        `SELECT id, user_id, organization_id, family_id, revoked_at, expires_at
         FROM refresh_tokens
         WHERE token_hash = $1`,
        [incomingHash],
      );

      const stored = tokenRes.rows[0];
      if (!stored) {
        throw new AppError(
          401,
          "INVALID_REFRESH_TOKEN",
          "Refresh token is invalid.",
        );
      }

      // Reuse detection: if a previously rotated/revoked token is replayed, revoke the entire token family.
      if (stored.revoked_at !== null) {
        await tx.query(
          `UPDATE refresh_tokens
           SET revoked_at = NOW()
           WHERE family_id = $1 AND revoked_at IS NULL`,
          [stored.family_id],
        );
        throw new AppError(
          401,
          "REFRESH_TOKEN_REUSED",
          "Refresh token reuse detected. All sessions in this family have been revoked.",
        );
      }

      if (new Date(stored.expires_at).getTime() < Date.now()) {
        throw new AppError(
          401,
          "REFRESH_TOKEN_EXPIRED",
          "Refresh token has expired.",
        );
      }

      const userRes = await tx.query<{
        id: string;
        email: string;
        full_name: string;
        is_platform_admin: boolean;
        role: UserRole;
      }>(
        `SELECT u.id, u.email, u.full_name, u.is_platform_admin, m.role
         FROM users u
         JOIN memberships m ON m.user_id = u.id
         WHERE u.id = $1 AND m.organization_id = $2`,
        [stored.user_id, stored.organization_id],
      );

      const user = userRes.rows[0];
      if (!user) {
        throw new AppError(401, "USER_NOT_FOUND", "Session user not found.");
      }

      const nextRawRefresh = crypto.randomBytes(32).toString("base64url");
      const nextId = `rt_${crypto.randomUUID()}`;
      const expiresAt = new Date(
        Date.now() + REFRESH_TTL_DAYS * 24 * 60 * 60 * 1000,
      ).toISOString();

      await tx.query(
        `UPDATE refresh_tokens
         SET revoked_at = NOW(), replaced_by_token_id = $1
         WHERE id = $2`,
        [nextId, stored.id],
      );

      await tx.query(
        `INSERT INTO refresh_tokens (id, user_id, organization_id, token_hash, family_id, expires_at)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          nextId,
          user.id,
          stored.organization_id,
          hashOpaqueToken(nextRawRefresh),
          stored.family_id,
          expiresAt,
        ],
      );

      const accessToken = issueAccessToken({
        id: user.id,
        email: user.email,
        fullName: user.full_name,
        organizationId: stored.organization_id,
        role: user.role,
        isPlatformAdmin: user.is_platform_admin,
      });

      return {
        accessToken,
        refreshToken: nextRawRefresh,
        expiresInSeconds: ACCESS_TTL_SECONDS,
        user: {
          id: user.id,
          email: user.email,
          fullName: user.full_name,
          organizationId: stored.organization_id,
          role: user.role,
        },
      };
    });
  }

  async logout(
    auth: AuthContext & { exp: number },
    rawRefreshToken?: string,
  ): Promise<void> {
    this.blocklist.revoke(auth.tokenId, auth.exp);

    if (rawRefreshToken) {
      const hash = hashOpaqueToken(rawRefreshToken);
      const res = await this.db.query<{ family_id: string }>(
        "SELECT family_id FROM refresh_tokens WHERE token_hash = $1",
        [hash],
      );
      const familyId = res.rows[0]?.family_id;
      if (familyId) {
        await this.db.query(
          "UPDATE refresh_tokens SET revoked_at = NOW() WHERE family_id = $1 AND revoked_at IS NULL",
          [familyId],
        );
      }
    }
  }
}
