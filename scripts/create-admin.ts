/**
 * Creates (or resets the password of) the administrator account.
 * There is no public registration — this is the only way to create an admin.
 *
 *   npm run admin:create
 *
 * Reads ADMIN_EMAIL / ADMIN_NAME / ADMIN_PASSWORD from the environment when
 * present (useful in CI), otherwise prompts interactively. The password is
 * never stored — only its scrypt hash.
 */
import "dotenv/config";
import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";
import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "../src/generated/prisma/client";
import { hashPassword, PASSWORD_MIN_LENGTH } from "../src/lib/auth/password";

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });

async function main() {
  const rl = createInterface({ input: stdin, output: stdout });
  const ask = async (q: string, fallback?: string) => fallback ?? (await rl.question(q)).trim();

  // Empty values count as unset, so `$env:ADMIN_EMAIL=""` forces the interactive prompts.
  const email = (await ask("Admin email: ", process.env.ADMIN_EMAIL || undefined)).toLowerCase();
  const name = await ask("Display name: ", process.env.ADMIN_NAME || undefined);
  const password = await ask(`Password (min ${PASSWORD_MIN_LENGTH} chars): `, process.env.ADMIN_PASSWORD || undefined);
  rl.close();

  // Guard: never create the local test administrator on a remote (production) database.
  const host = new URL(process.env.DATABASE_URL!).hostname;
  const local = host === "localhost" || host === "127.0.0.1";
  if (!local && (email.endsWith(".test") || email.endsWith(".example") || email.endsWith(".invalid"))) {
    throw new Error(`Refusing to create test account "${email}" on remote database host "${host}". Use your real email.`);
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Invalid email.");
  if (!name) throw new Error("Name is required.");
  if (password.length < PASSWORD_MIN_LENGTH) throw new Error(`Password must be at least ${PASSWORD_MIN_LENGTH} characters.`);

  const passwordHash = await hashPassword(password);
  const user = await db.user.upsert({
    where: { email },
    create: { email, name, passwordHash, role: "ADMIN" },
    update: { name, passwordHash, role: "ADMIN" },
  });
  // Resetting credentials signs out existing sessions.
  await db.session.deleteMany({ where: { userId: user.id } });
  console.log(`Administrator ready: ${user.email}`);
}

main()
  .catch((err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
