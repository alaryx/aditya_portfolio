import "dotenv/config";
import { defineConfig } from "prisma/config";

/**
 * `prisma generate` (run on install) doesn't need a database, so the
 * datasource is only set when a URL exists — a fresh clone can install
 * before .env is created. Migrate/seed commands require it.
 *
 * Hosted PostgreSQL usually provides a pooled URL (for the app) and a direct
 * URL (for migrations). Migrations use DIRECT_URL when set, else DATABASE_URL.
 */
const migrationUrl = process.env.DIRECT_URL || process.env.DATABASE_URL;
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  ...(migrationUrl ? { datasource: { url: migrationUrl } } : {}),
});
