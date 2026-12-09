import { newDb } from "pg-mem";
import type { DbClient, DbPool } from "../db/connection.js";
import { runMigrations } from "../db/migrate.js";
import { seedDatabase } from "../db/seed.js";

export async function createTestDb(): Promise<DbPool> {
  const mem = newDb({ autoCreateForeignKeyIndices: true });
  const pg = mem.adapters.createPg();
  const pool = new pg.Pool();

  const db: DbPool = {
    query: (text, params) => pool.query(text, params),
    async transaction<T>(fn: (client: DbClient) => Promise<T>): Promise<T> {
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        const result = await fn({
          query: (text, params) => client.query(text, params),
        });
        await client.query("COMMIT");
        return result;
      } catch (err) {
        await client.query("ROLLBACK");
        throw err;
      } finally {
        client.release();
      }
    },
    close: () => pool.end(),
  };

  await runMigrations(db);
  await seedDatabase(db);
  return db;
}
