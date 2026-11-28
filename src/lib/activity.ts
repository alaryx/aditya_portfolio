import { db } from "@/lib/db";

/** Records a content change for the dashboard's "recent changes" feed. Never throws. */
export async function logActivity(userId: string | null, action: string, entityType: string, summary: string, entityId?: string) {
  try {
    await db.activityLog.create({ data: { userId, action, entityType, entityId, summary } });
  } catch (err) {
    console.error("[activity]", err);
  }
}
