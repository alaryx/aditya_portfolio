import { z } from "zod";

import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { apiOk, authorizeAdmin, paginationSchema, route } from "@/lib/http";
import { INQUIRY_TYPES } from "@/lib/validations";

const query = paginationSchema.extend({
  status: z.enum(["NEW", "READ", "REPLIED", "ARCHIVED", "ACTIVE"]).optional(),
  inquiryType: z.enum(INQUIRY_TYPES).optional(),
  q: z.string().trim().max(100).optional(),
});

export const GET = route(async (request: Request) => {
  await authorizeAdmin(request);
  const p = query.parse(Object.fromEntries(new URL(request.url).searchParams));
  const where: Prisma.ContactMessageWhereInput = {
    ...(p.status === "ACTIVE" ? { status: { not: "ARCHIVED" } } : p.status ? { status: p.status } : {}),
    ...(p.inquiryType ? { inquiryType: p.inquiryType } : {}),
    ...(p.q
      ? {
          OR: [
            { name: { contains: p.q, mode: "insensitive" } },
            { email: { contains: p.q, mode: "insensitive" } },
            { subject: { contains: p.q, mode: "insensitive" } },
            { message: { contains: p.q, mode: "insensitive" } },
          ],
        }
      : {}),
  };
  const [total, items] = await db.$transaction([
    db.contactMessage.count({ where }),
    db.contactMessage.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (p.page - 1) * p.pageSize,
      take: p.pageSize,
      include: { relatedProject: { select: { id: true, title: true, slug: true } } },
    }),
  ]);
  return apiOk({ items, total, page: p.page, pageSize: p.pageSize });
});
