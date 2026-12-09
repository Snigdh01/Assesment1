import { createApp } from "./app.js";
import { createPgPool } from "./db/connection.js";

const PORT = Number(process.env.PORT ?? 4000);
const DATABASE_URL =
  process.env.DATABASE_URL ??
  "postgresql://worksphere:worksphere@localhost:5432/worksphere";

const db = createPgPool(DATABASE_URL);
const { app, queue } = createApp({ db });

const server = app.listen(PORT, () => {
  console.log(
    JSON.stringify({
      level: "info",
      event: "server.started",
      port: PORT,
    }),
  );
});

async function shutdown(signal: string) {
  console.log(JSON.stringify({ level: "info", event: "server.stopping", signal }));
  queue.markShuttingDown();
  server.close(async () => {
    await db.close();
    process.exit(0);
  });
}

process.on("SIGTERM", () => void shutdown("SIGTERM"));
process.on("SIGINT", () => void shutdown("SIGINT"));
