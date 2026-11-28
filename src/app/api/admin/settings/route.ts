import type { Prisma } from "@/generated/prisma/client";
import { logActivity } from "@/lib/activity";
import { invalidate } from "@/lib/cache-tags";
import { db } from "@/lib/db";
import { apiOk, authorizeAdmin, parseJson, route } from "@/lib/http";
import { settingsInput } from "@/lib/validations";

export const GET = route(async (request: Request) => {
  await authorizeAdmin(request);
  const rows = await db.siteSetting.findMany();
  return apiOk(Object.fromEntries(rows.map((r) => [r.key, r.value])));
});

/** Settings are a fixed, validated set of keys — no arbitrary key/value writes. */
export const PUT = route(async (request: Request) => {
  const user = await authorizeAdmin(request);
  const data = await parseJson(request, settingsInput);
  await db.$transaction(
    Object.entries(data).map(([key, value]) =>
      db.siteSetting.upsert({
        where: { key },
        create: { key, value: value as Prisma.InputJsonValue },
        update: { value: value as Prisma.InputJsonValue },
      }),
    ),
  );
  invalidate("settings");
  await logActivity(user.id, "update", "settings", "Updated site settings");
  return apiOk(data);
});
