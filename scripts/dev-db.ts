/**
 * Local PostgreSQL for development and tests — a real PostgreSQL 17 server
 * (via `embedded-postgres`) whose data lives in ./.pgdata (gitignored).
 *
 * Connection details come from DATABASE_URL in .env, so there is one source
 * of truth. Production uses a managed PostgreSQL instance instead.
 *
 *   npm run db:dev      # start (keeps running until Ctrl+C)
 */
import "dotenv/config";
import { existsSync } from "node:fs";
import path from "node:path";
import EmbeddedPostgres from "embedded-postgres";

const raw = process.env.DATABASE_URL;
if (!raw) {
  console.error("DATABASE_URL is not set. Copy .env.example to .env first.");
  process.exit(1);
}

const url = new URL(raw);
if (!["127.0.0.1", "localhost"].includes(url.hostname)) {
  console.error("db:dev only manages a local database. DATABASE_URL points elsewhere.");
  process.exit(1);
}

const databaseDir = path.resolve(process.cwd(), ".pgdata");
const database = url.pathname.replace(/^\//, "") || "portfolio";

const pg = new EmbeddedPostgres({
  databaseDir,
  user: decodeURIComponent(url.username),
  password: decodeURIComponent(url.password),
  port: Number(url.port || 5432),
  persistent: true,
  onLog: () => {},
});

async function main() {
  const fresh = !existsSync(path.join(databaseDir, "PG_VERSION"));
  if (fresh) {
    console.log("Initialising a new local cluster in .pgdata …");
    await pg.initialise();
  }
  await pg.start();

  const client = pg.getPgClient("postgres", "127.0.0.1");
  await client.connect();
  const { rowCount } = await client.query("SELECT 1 FROM pg_database WHERE datname = $1", [database]);
  await client.end();
  if (!rowCount) {
    await pg.createDatabase(database);
    console.log(`Created database "${database}".`);
  }

  console.log(`PostgreSQL running on 127.0.0.1:${url.port} (database "${database}"). Ctrl+C to stop.`);

  const shutdown = async () => {
    await pg.stop();
    process.exit(0);
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
  // Keep the process alive.
  setInterval(() => {}, 1 << 30);
}

main().catch(async (err) => {
  console.error(err);
  await pg.stop().catch(() => {});
  process.exit(1);
});
