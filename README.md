# Aditya Kumar Singh — Portfolio & CMS

A full-stack, database-driven portfolio with a private content management dashboard.

- **Public site:** a multi-page portfolio. Every page is rendered from PostgreSQL, with the animated *From Code to Creation* hero, project case studies, skill pages, an interactive resume, search (Ctrl/⌘ + K) and a contact form.
- **Admin dashboard (`/admin`):** projects, experience, skills, education, certifications, achievements, leadership, profile, resume, media, messages, analytics and settings. You can edit everything without touching code, and changes appear on the public site immediately.

> Architecture, security model and data model: **[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)**

## Stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 16.4 (App Router, Cache Components, Partial Prefetching), React 19, TypeScript (strict) |
| Styling | Tailwind CSS 4, Manrope + IBM Plex Mono |
| Data | PostgreSQL + Prisma 7 (`prisma-client` generator, `@prisma/adapter-pg`) |
| Validation | Zod 4 — one schema per entity, shared by API and forms |
| Auth | Custom DB-backed sessions + scrypt (see Architecture §2 for the reasoning) |
| Media | Cloudinary (signed direct uploads, REST API — no SDK) |
| Email | Resend (HTTP API) |
| Motion | GSAP (hero timeline), CSS scroll-driven animations |
| Charts | Recharts (admin analytics, real data only) |
| Tests | Vitest (unit + integration), Playwright (end-to-end) |

## Pages

**Public:** `/`, `/about`, `/projects`, `/projects/[slug]`, `/experience`, `/experience/[slug]`, `/skills`, `/skills/[slug]`, `/achievements`, `/achievements/[slug]`, `/education`, `/certifications`, `/resume`, `/contact`, plus `/sitemap.xml` and `/robots.txt`.

**Admin:** `/admin/login`, `/admin`, `/admin/projects` (`/new`, `/[id]/edit`), `/admin/experience`, `/admin/skills`, `/admin/education`, `/admin/certifications`, `/admin/achievements`, `/admin/leadership`, `/admin/profile`, `/admin/messages`, `/admin/media`, `/admin/analytics`, `/admin/settings`.

## API

| Method | Endpoint | Access |
| --- | --- | --- |
| GET | `/api/projects` (`q`, `category`, `skill`, `featured`, `sort`, `page`, `pageSize`), `/api/projects/[slug]` | public, published only |
| GET | `/api/skills`, `/api/experience`, `/api/education`, `/api/certifications`, `/api/achievements`, `/api/search?q=` | public |
| POST | `/api/contact`, `/api/analytics` | public, validated, rate-limited, same-origin |
| POST | `/api/auth/login`, `/api/auth/logout` | rate-limited, same-origin |
| GET/POST | `/api/admin/[resource]` | admin |
| GET/PATCH/DELETE | `/api/admin/[resource]/[id]` | admin |
| POST | `/api/admin/[resource]/reorder` | admin |
| PUT | `/api/admin/project-media/[projectId]` | admin |
| GET/POST | `/api/admin/media`, POST `/api/admin/media/signature`, GET/PATCH/DELETE `/api/admin/media/[id]` | admin |
| GET/PATCH/DELETE | `/api/admin/messages`, `/api/admin/messages/[id]` | admin |
| GET/PUT | `/api/admin/profile`, `/api/admin/settings` | admin |
| GET | `/api/admin/analytics?days=` | admin |

`[resource]` is one of `projects`, `skills`, `skill-categories`, `experience`, `education`, `certifications`, `achievements`, `leadership`. Responses are `{ ok: true, data }` or `{ ok: false, error: { code, message, fields? } }`.

## Local development

Requirements: Node.js 22+.

```bash
npm install                 # also generates the Prisma client
cp .env.example .env        # then set DATABASE_URL and AUTH_SECRET (see comments)
npm run db:dev              # terminal 1 — starts a local PostgreSQL 17 (data in ./.pgdata)
npm run db:migrate          # apply migrations
npm run db:seed             # load content from the resume (safe to re-run)
npm run admin:create        # create the administrator (prompts for email + password)
npm run dev                 # terminal 2 — http://localhost:3000, dashboard at /admin
```

`db:dev` runs a real PostgreSQL server through the `embedded-postgres` package, so you don't need a system install or Docker. To use your own PostgreSQL instead, point `DATABASE_URL` at it and skip `db:dev`.

### Database

- Schema: `prisma/schema.prisma`. Create a migration after schema changes with `npm run db:migrate -- --name <change>`. Apply in production with `npm run db:deploy`.
- Seed: `npm run db:seed` upserts by stable slugs and **never overwrites existing records**, so edits made in the dashboard survive. `SEED_OVERWRITE=1 npm run db:seed` resets seeded records to the seed values.
- Unverified projects (the HackRepo and SIH builds) are seeded as **drafts** until their details are confirmed.
- Browse data: `npm run db:studio`.

### Creating the first administrator

There is no sign-up page.

```bash
npm run admin:create
```

The script prompts for email, name and password (12+ characters). In CI or automation it reads `ADMIN_EMAIL`, `ADMIN_NAME` and `ADMIN_PASSWORD` instead. It stores only a scrypt hash. Running it again for the same email resets the password and signs out all existing sessions.

### Cloudinary

1. Create a Cloudinary account and copy **Cloud name**, **API key** and **API secret** from the dashboard.
2. Set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` and `CLOUDINARY_API_SECRET` (server environment only).
3. Restart the server. Uploads appear in **Admin → Media library** and inside the project, profile and certification editors.

Limits: images up to 10 MB (jpg, png, webp, avif, gif), video up to 100 MB (mp4, webm, mov), PDF up to 10 MB. Until Cloudinary is configured, uploads are disabled with a clear message. Projects fall back to their labelled illustrative mockups.

### Resend

Set `RESEND_API_KEY` and `CONTACT_TO_EMAIL`, plus a verified `CONTACT_FROM_EMAIL` for your own domain. Every contact submission is stored first, then an email notification is attempted. The real status (`SENT`, `FAILED`, `NOT_CONFIGURED`) is saved on the message and shown to the visitor truthfully.

## Testing

```bash
npm run typecheck       # next typegen + tsc
npm run lint
npm test                # Vitest: unit tests + integration tests (integration needs a running server + ADMIN_* env)
npm run test:e2e        # Playwright against the running server (uses installed Chrome; PW_CHANNEL= for bundled Chromium)
npm run build
```

Integration tests run against the live server and real database. They cover authentication, CSRF and role checks, login rate limiting, validation errors, draft privacy, publish → immediate revalidation, relationship-safe deletes, media reference protection, forged-upload rejection, and the contact pipeline (storage, honeypot, truthful email status). They create and remove their own records.

## Deployment (Vercel + managed PostgreSQL)

**Step-by-step guide: [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).** In short:

1. Push to GitHub and create a managed PostgreSQL database (Neon). It gives you a pooled `DATABASE_URL` and a direct `DIRECT_URL`; migrations use the direct one.
2. From your machine, against the production database: `npx prisma migrate deploy`, `npm run db:seed`, `npm run admin:create`.
3. Import the repo in Vercel and add the environment variables (no `ADMIN_*`). Vercel runs the `vercel-build` script (`prisma migrate deploy && next build`) automatically.
4. Add a custom domain, update `NEXT_PUBLIC_SITE_URL`, and verify a sending domain in Resend for `CONTACT_FROM_EMAIL`.

CI (`.github/workflows/ci.yml`) runs typecheck, lint, unit and integration tests and a production build against a PostgreSQL service container.

## Content notes

- All content comes from the resume. Unknown facts are left empty rather than invented. That includes project URLs, certificate IDs and verification links, and achievement dates known only to the year.
- Project previews without uploaded media use built-in interface mockups, and each one is labelled *"Illustrative mockup — not a product screenshot"*.
- The phone number and residential address are never published.
