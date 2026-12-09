-- Tenant-first composite indexes to support paginated queries and avoid full table scans

CREATE INDEX IF NOT EXISTS idx_memberships_org_user
  ON memberships (organization_id, user_id);

CREATE INDEX IF NOT EXISTS idx_invitations_org_status
  ON invitations (organization_id, status);

CREATE INDEX IF NOT EXISTS idx_refresh_tokens_family
  ON refresh_tokens (family_id, revoked_at);

CREATE INDEX IF NOT EXISTS idx_projects_org_status
  ON projects (organization_id, status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_milestones_org_project
  ON milestones (organization_id, project_id);

CREATE INDEX IF NOT EXISTS idx_tasks_org_project_status
  ON tasks (organization_id, project_id, status);

CREATE INDEX IF NOT EXISTS idx_tasks_org_assignee
  ON tasks (organization_id, assignee_user_id, status);

CREATE INDEX IF NOT EXISTS idx_comments_org_task
  ON comments (organization_id, task_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_attachments_org_task
  ON attachments (organization_id, task_id);

CREATE INDEX IF NOT EXISTS idx_audit_events_org_created
  ON audit_events (organization_id, created_at DESC);
