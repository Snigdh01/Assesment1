export type UserRole =
  | "platform_admin"
  | "org_owner"
  | "project_manager"
  | "team_member"
  | "auditor";

export interface AuthContext {
  userId: string;
  email: string;
  fullName: string;
  organizationId: string;
  role: UserRole;
  isPlatformAdmin: boolean;
  tokenId: string;
}

export interface PaginationParams {
  page: number;
  limit: number;
}

export interface PaginatedResult<T> {
  items: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}
