import { z } from "zod";

import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { apiOk, paginationSchema, route } from "@/lib/http";
import { PUBLIC_PROJECT } from "@/lib/services/public";

const query = paginationSchema.extend({
  q: z.string().trim().max(80).optional(),
  category: z.string().trim().max(80).optional(),
  skill: z.string().trim().max(80).optional(),
  featured: z.enum(["true", "false"]).optional(),
  sort: z.enum(["featured", "newest", "title"]).default("featured"),
});

/** GET /api/projects — public, published-only, filterable and paginated. */
export const GET = route(async (request: Request) => {
  const p = query.parse(Object.fromEntries(new URL(request.url).searchParams));
  const where: Prisma.ProjectWhereInput = {
    ...PUBLIC_PROJECT,
    ...(p.category ? { category: p.category } : {}),
    ...(p.skill ? { skills: { some: { skill: { slug: p.skill } } } } : {}),
    ...(p.featured ? { featured: p.featured === "true" } : {}),
    ...(p.q ? { OR: [{ title: { contains: p.q, mode: "insensitive" } }, { shortDescription: { contains: p.q, mode: "insensitive" } }] } : {}),
  };
  const orderBy: Prisma.ProjectOrderByWithRelationInput[] =
    p.sort === "newest" ? [{ createdAt: "desc" }] : p.sort === "title" ? [{ title: "asc" }] : [{ featured: "desc" }, { displayOrder: "asc" }];

  const [total, items] = await db.$transaction([
    db.project.count({ where }),
    db.project.findMany({
      where,
      orderBy,
      skip: (p.page - 1) * p.pageSize,
      take: p.pageSize,
      select: {
        slug: true,
        title: true,
        category: true,
        shortDescription: true,
        featured: true,
        status: true,
        githubUrl: true,
        liveUrl: true,
        skills: { select: { skill: { select: { name: true, slug: true } } } },
      },
    }),
  ]);
  return apiOk({ items, total, page: p.page, pageSize: p.pageSize });
});
