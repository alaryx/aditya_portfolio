# Architecture

This document explains how a request moves through the system, how content and media are stored, and why the main decisions were made.

## 1. Request flow

```mermaid
flowchart LR
  B[Browser] -->|HTML / RSC| N[Next.js 16 App Router]
  B -->|fetch JSON| API[Route Handlers /api/*]
  N --> SVC[Service layer<br/>src/lib/services]
  API --> AUTH{authorizeAdmin<br/>session + role + origin}
  AUTH -->|ok| VAL[Zod validation<br/>src/lib/validations]
  VAL --> SVC
  SVC --> P[Prisma Client<br/>+ pg driver adapter]
  P --> DB[(PostgreSQL)]
  API -->|on write| REV[revalidateTag<br/>src/lib/cache-tags]
  REV -.expires.-> N
```

**Public pages** are Server Components. They call cached getters in `src/lib/services/public.ts`. Each getter is a `"use cache"` function tagged by content type (`projects`, `skills`, `experience` …) with `cacheLife("max")`, so pages ship from the prerendered static shell and do no per-request database work.

**Admin writes** go through `/api/admin/*` Route Handlers. Every handler:

1. calls `authorizeAdmin()`, which checks the Origin header (CSRF), the DB-backed session and the `ADMIN` role;
2. validates the body with the shared Zod schema;
3. writes through the resource registry (`src/lib/services/admin-resources.ts`), using a transaction whenever join tables change;
4. calls `invalidate(tag)`, which runs `revalidateTag(tag, { expire: 0 })` across related tags. For example, editing a project also refreshes skills and experience pages;
5. records an `ActivityLog` row for the dashboard.

The result: a change in the dashboard is visible on the next public request, without a rebuild.

**Drafts** are filtered in the query (`PUBLIC_PROJECT = { status: { in: [PUBLISHED, ARCHIVED] } }`, `published: true` for experience). The UI never relies on hiding records. Achievement links to draft projects are stripped server-side.

## 2. Authentication & security

| Concern | Implementation |
| --- | --- |
| Passwords | Node `scrypt` (N=16384, r=8, p=1, 16-byte salt), constant-time compare. A dummy hash is checked for unknown emails, so timing doesn't reveal which accounts exist. |
| Sessions | 32-byte random token in an `HttpOnly`, `SameSite=Lax` (and `Secure` in production) cookie. Only its SHA-256 hash is stored in `Session`. 7-day expiry, server-side revocation on logout and on password reset. |
| Authorization | `requireAdmin()` in every admin page; `authorizeAdmin()` in every admin route. `proxy.ts` only does an optimistic redirect — it is not the security boundary. |
| CSRF | Mutating requests must carry a same-host `Origin`/`Referer`, in addition to `SameSite=Lax`. |
| Rate limiting | PostgreSQL sliding window (`RateLimitEvent`), keys HMAC-hashed with `AUTH_SECRET`: failed logins 5/15 min per account + 20/15 min per IP (successful sign-ins are not counted); contact 5/hour per IP; analytics 120/10 min per IP. |
| Registration | None. The administrator is created by `npm run admin:create`. |
| Errors | Known Prisma errors map to 404/409; anything else returns a generic 500 and is logged server-side only. |
| Headers | `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options: DENY`, `Permissions-Policy`; `X-Robots-Tag: noindex` on `/admin`. |

**Why custom sessions instead of Auth.js?** The site has one credentials-based administrator and uses Next.js 16 Cache Components. A small, auditable session layer (about 100 lines in `src/lib/auth`) avoids version-compatibility risk, keeps sessions revocable in the database, and follows the session patterns in the Next.js 16 authentication guides.

## 3. Media (Cloudinary)

```mermaid
sequenceDiagram
  participant A as Admin browser
  participant S as Next.js API
  participant C as Cloudinary
  participant D as PostgreSQL
  A->>A: validate type & size locally
  A->>S: POST /api/admin/media/signature {kind, bytes, format}
  S->>S: authorizeAdmin + re-check limits
  S-->>A: signature for {timestamp, folder, allowed_formats}
  A->>C: upload file directly (with progress)
  C-->>A: {public_id, version, signature, …}
  A->>S: POST /api/admin/media (Cloudinary response)
  S->>S: verify Cloudinary's response signature
  S->>D: insert MediaAsset
  S-->>A: asset → available in editors
```

- The API secret never leaves the server. The browser can only upload to the server-chosen folder and formats it was signed for.
- The server verifies Cloudinary's own response signature (`public_id` + `version`) before trusting the metadata the browser forwards.
- **Safe deletion:** `ProjectMedia → MediaAsset` uses `onDelete: Restrict`, and the delete endpoint refuses while any project, profile, certification, achievement or experience still references the asset. The file is deleted from Cloudinary first and the database row second, so a failed remote delete never leaves a file without a database record.
- Delivery: images go through `next/image` with Cloudinary `f_auto,q_auto` transformations; videos stream from Cloudinary.

## 4. Data model

```mermaid
erDiagram
  User ||--o{ Session : has
  User ||--o{ ActivityLog : authored
  Profile }o--|| MediaAsset : "profileImage / resume"
  SkillCategory ||--o{ Skill : groups
  Project ||--o{ ProjectSkill : uses
  Skill ||--o{ ProjectSkill : "used in"
  Experience ||--o{ ExperienceSkill : uses
  Skill ||--o{ ExperienceSkill : "used in"
  Experience ||--o{ ExperienceProject : produced
  Project ||--o{ ExperienceProject : "built during"
  Certification ||--o{ CertificationSkill : covers
  Skill ||--o{ CertificationSkill : "covered by"
  Project ||--o{ ProjectMedia : shows
  MediaAsset ||--o{ ProjectMedia : "appears in"
  Certification }o--o| MediaAsset : certificate
  Achievement }o--o| MediaAsset : image
  Achievement }o--o| Project : "relates to"
  Experience }o--o| MediaAsset : media
  ContactMessage }o--o| Project : "about"
  AnalyticsEvent }o--o| Project : "views"
```

Key rules:

- **Unique slugs** on Project, Skill, SkillCategory, Experience, Certification, Achievement and Leadership.
- **Join tables** (`ProjectSkill`, `ExperienceSkill`, `ExperienceProject`, `CertificationSkill`) use composite primary keys. They cascade when the owning record is deleted and **restrict** deleting a skill that is still linked. The API also pre-checks and returns a readable 409.
- **Lists** (features, responsibilities, learnings …) are PostgreSQL `text[]` columns. The **architecture diagram** is a validated JSON structure (`{ nodes, edges }`) because its shape is genuinely flexible. It stays `NULL` when the real architecture isn't documented.
- **Indexes** cover the public listing paths (`status, displayOrder`), join lookups (`skillId`, `projectId`), analytics (`type, createdAt`) and rate limiting (`bucket, key, createdAt`).
- **Privacy:** `AnalyticsEvent` stores event type, path, optional project and referrer *hostname* only. There are no IPs, user agents, cookies or visitor IDs, and Do Not Track / Global Privacy Control are honoured client-side.

## 5. Rendering & caching model (Next.js 16 Cache Components)

| Route type | Strategy |
| --- | --- |
| Static pages (`/`, `/about`, `/projects` …) | Cached getters → prerendered static shell; revalidated by tag. |
| Detail pages (`/projects/[slug]` …) | `generateStaticParams` prerenders known slugs; URL-specific content streams behind `<Suspense>` so navigations stay instant. Unknown or draft slugs render the not-found UI (`noindex`). |
| `/projects` filters, `/contact` prefill | Client components reading `useSearchParams` behind `<Suspense>`. |
| `/admin/*` | Session read at request time behind `<Suspense>`; uncached Prisma queries. |
| `/api/*` GET | Public reads reuse the cached getters; search and pagination are dynamic. |

## 6. Folder structure

```
prisma/            schema, migrations, idempotent seed + seed data
scripts/           dev-db (local PostgreSQL), create-admin
src/app/(site)/    public pages (home, about, projects/[slug], experience/[slug], skills/[slug], …)
src/app/admin/     login + (dashboard) CMS pages
src/app/api/       Route Handlers (public, auth, admin)
src/components/    animations, layout, site, projects, skills, experience, admin, ui
src/lib/           db, auth, http, validations, cloudinary, email, rate-limit, cache-tags
src/lib/services/  public (cached reads), admin-resources (writes), search, analytics
tests/             unit (Vitest), integration (Vitest → live server), e2e (Playwright)
```
