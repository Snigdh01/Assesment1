import crypto from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createPgPool, type DbPool } from "./connection.js";
import { runMigrations } from "./migrate.js";

const __filename = fileURLToPath(import.meta.url);

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(expectedHex, "hex");
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export async function seedDatabase(db: DbPool): Promise<void> {
  await db.transaction(async (tx) => {
    await tx.query(
      `INSERT INTO organizations (id, name, slug, plan)
       VALUES
         ('org_acme', 'Acme Cloud Corp', 'acme-cloud', 'enterprise'),
         ('org_northstar', 'Northstar BioLabs', 'northstar-labs', 'growth')
       ON CONFLICT (id) DO NOTHING`,
    );

    const demoUsers = [
      {
        id: "usr_admin_01",
        email: "admin@worksphere.dev",
        name: "Aarav Mehta",
        pw: "WorkSphere!Admin1",
        admin: true,
        orgId: "org_acme",
        role: "platform_admin",
      },
      {
        id: "usr_owner_01",
        email: "owner@acme.dev",
        name: "Elena Vance",
        pw: "WorkSphere!Owner1",
        admin: false,
        orgId: "org_acme",
        role: "org_owner",
      },
      {
        id: "usr_pm_01",
        email: "manager@acme.dev",
        name: "Marcus Chen",
        pw: "WorkSphere!Manager1",
        admin: false,
        orgId: "org_acme",
        role: "project_manager",
      },
      {
        id: "usr_member_01",
        email: "member@acme.dev",
        name: "Priya Nair",
        pw: "WorkSphere!Member1",
        admin: false,
        orgId: "org_acme",
        role: "team_member",
      },
      {
        id: "usr_auditor_01",
        email: "auditor@acme.dev",
        name: "David Kowalski",
        pw: "WorkSphere!Auditor1",
        admin: false,
        orgId: "org_acme",
        role: "auditor",
      },
      {
        id: "usr_north_01",
        email: "owner@northstar.dev",
        name: "Hannah Brooks",
        pw: "WorkSphere!North1",
        admin: false,
        orgId: "org_northstar",
        role: "org_owner",
      },
    ];

    for (const u of demoUsers) {
      await tx.query(
        `INSERT INTO users (id, email, full_name, password_hash, is_platform_admin)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (id) DO NOTHING`,
        [u.id, u.email, u.name, hashPassword(u.pw), u.admin],
      );
      await tx.query(
        `INSERT INTO memberships (id, organization_id, user_id, role)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (organization_id, user_id) DO NOTHING`,
        [`mem_${u.id}`, u.orgId, u.id, u.role],
      );
    }

    await tx.query(
      `INSERT INTO teams (id, organization_id, name)
       VALUES ('team_core', 'org_acme', 'Core Platform')
       ON CONFLICT (id) DO NOTHING`,
    );

    await tx.query(
      `INSERT INTO projects (id, organization_id, name, key, description, status, owner_user_id, due_date, version)
       VALUES
         ('prj_acme_01', 'org_acme', 'Customer Onboarding Portal', 'ACME', 'Multi-step tenant provisioning workflow', 'active', 'usr_pm_01', '2026-12-28', 1),
         ('prj_north_01', 'org_northstar', 'Lab Sample Telemetry', 'NSLB', 'Confidential Northstar BioLabs project', 'active', 'usr_north_01', '2027-01-15', 1)
       ON CONFLICT (id) DO NOTHING`,
    );

    await tx.query(
      `INSERT INTO milestones (id, organization_id, project_id, title, due_date, status)
       VALUES ('mil_01', 'org_acme', 'prj_acme_01', 'Beta Tenant Rollout', '2026-12-20', 'in_progress')
       ON CONFLICT (id) DO NOTHING`,
    );

    await tx.query(
      `INSERT INTO tasks (id, organization_id, project_id, milestone_id, title, description, status, priority, assignee_user_id, due_date, version)
       VALUES
         ('tsk_01', 'org_acme', 'prj_acme_01', 'mil_01', 'Implement role-based App Router layouts', 'Server Component auth guard verification', 'in_review', 'high', 'usr_member_01', '2026-12-14', 1),
         ('tsk_north_01', 'org_northstar', 'prj_north_01', NULL, 'Northstar restricted compliance task', 'Isolated to org_northstar only', 'todo', 'high', 'usr_north_01', '2026-12-22', 1)
       ON CONFLICT (id) DO NOTHING`,
    );
  });
}

if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(__filename)
) {
  const url =
    process.env.DATABASE_URL ??
    "postgresql://worksphere:worksphere@localhost:5432/worksphere";
  const db = createPgPool(url);
  runMigrations(db)
    .then(() => seedDatabase(db))
    .then(() => {
      console.log(JSON.stringify({ event: "seed.complete" }));
      return db.close();
    })
    .catch((err) => {
      console.error("Seed failed:", err);
      process.exit(1);
    });
}
