import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createPgPool, type DbPool } from "./connection.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export async function runMigrations(
  db: DbPool,
  migrationsDir = path.join(__dirname, "migrations"),
): Promise<string[]> {
  const files = fs
    .readdirSync(migrationsDir)
    .filter((f) => f.endsWith(".sql"))
    .sort();

  const applied: string[] = [];

  for (const file of files) {
    const sql = fs.readFileSync(path.join(migrationsDir, file), "utf8");
    const existsRes = await db
      .query<{ version: string }>(
        "SELECT version FROM schema_migrations WHERE version = $1",
        [file],
      )
      .catch(() => ({ rows: [] as Array<{ version: string }> }));

    if (existsRes.rows.length > 0) {
      continue;
    }

    await db.transaction(async (tx) => {
      await tx.query(sql);
      await tx.query(
        "INSERT INTO schema_migrations (version) VALUES ($1) ON CONFLICT DO NOTHING",
        [file],
      );
    });
    applied.push(file);
  }

  return applied;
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
    .then((applied) => {
      console.log(
        JSON.stringify({ event: "migrations.complete", applied }),
      );
      return db.close();
    })
    .catch((err) => {
      console.error("Migration failed:", err);
      process.exit(1);
    });
}
