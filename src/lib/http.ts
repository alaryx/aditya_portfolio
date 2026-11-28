import { unstable_rethrow } from "next/navigation";
import { z, type ZodType } from "zod";

import { Prisma } from "@/generated/prisma/client";
import { getSessionUser, type SessionUser } from "@/lib/auth/session";

/** Consistent JSON error shape: { ok: false, error: { code, message, fields? } }. */
export function apiError(status: number, code: string, message: string, fields?: Record<string, string[]>) {
  return Response.json({ ok: false, error: { code, message, ...(fields ? { fields } : {}) } }, { status });
}

export function apiOk<T>(data: T, status = 200) {
  return Response.json({ ok: true, data }, { status });
}

export class HttpError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public fields?: Record<string, string[]>,
  ) {
    super(message);
  }
}

export async function parseJson<T>(request: Request, schema: ZodType<T>): Promise<T> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    throw new HttpError(400, "invalid_json", "Request body must be valid JSON.");
  }
  const result = schema.safeParse(body);
  if (!result.success) {
    const fields: Record<string, string[]> = {};
    for (const issue of result.error.issues) {
      const key = issue.path.join(".") || "_";
      (fields[key] ??= []).push(issue.message);
    }
    throw new HttpError(422, "validation_failed", "Some fields are invalid.", fields);
  }
  return result.data;
}

/**
 * CSRF defence for cookie-authenticated mutations: the Origin (or Referer)
 * must match this server's host. Combined with SameSite=Lax cookies.
 */
export function assertSameOrigin(request: Request) {
  const method = request.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") return;
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  const origin = request.headers.get("origin") ?? request.headers.get("referer");
  if (!host || !origin) throw new HttpError(403, "forbidden_origin", "Cross-origin request rejected.");
  try {
    if (new URL(origin).host !== host) throw new Error();
  } catch {
    throw new HttpError(403, "forbidden_origin", "Cross-origin request rejected.");
  }
}

/** Every admin endpoint calls this — hiding the UI is not authorization. */
export async function authorizeAdmin(request: Request): Promise<SessionUser> {
  assertSameOrigin(request);
  const user = await getSessionUser();
  if (!user) throw new HttpError(401, "unauthenticated", "Sign in required.");
  if (user.role !== "ADMIN") throw new HttpError(403, "forbidden", "Administrator access required.");
  return user;
}

/** Maps thrown errors to safe responses; internals are logged, never returned. */
export function handleApiError(err: unknown) {
  if (err instanceof HttpError) return apiError(err.status, err.code, err.message, err.fields);
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === "P2002") return apiError(409, "conflict", "A record with that unique value (e.g. slug) already exists.");
    if (err.code === "P2025") return apiError(404, "not_found", "Record not found.");
    if (err.code === "P2003") return apiError(409, "in_use", "This record is still referenced by other content.");
  }
  console.error("[api]", err);
  return apiError(500, "internal", "Something went wrong. Please try again.");
}

/** Wraps a route handler with consistent error handling. */
export function route<A extends unknown[]>(fn: (...args: A) => Promise<Response>) {
  return async (...args: A) => {
    try {
      return await fn(...args);
    } catch (err) {
      // Let Next.js control-flow signals (dynamic bailout, redirect, notFound) propagate.
      unstable_rethrow(err);
      return handleApiError(err);
    }
  };
}

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});
