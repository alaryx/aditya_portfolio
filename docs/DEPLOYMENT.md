# Deployment guide

Step-by-step instructions for taking the portfolio from your computer to a live website.

**What you'll end up with**

```
GitHub (your code) ──push──▶ Vercel (builds + hosts the site)
                                 │
                                 ├──▶ Neon (production PostgreSQL)
                                 ├──▶ Cloudinary (images, videos, resume PDF)  — already set up
                                 └──▶ Resend (contact-form email notifications) — already set up
```

**Time:** about an hour the first time. **Cost:** every service below has a free tier that's enough for a personal portfolio. The only optional cost is a custom domain.

Commands are written for **PowerShell** (Windows). Run them from the project folder:

```powershell
cd C:\Users\Aditya\Desktop\aditya-portfolio\aditya_portfolio
```

---

## Step 0 — Accounts you need

| Service | Purpose | Sign up |
| --- | --- | --- |
| GitHub | Stores your code (repo already exists: `alaryx/aditya_portfolio`) | github.com |
| Vercel | Hosts the website | vercel.com, using **Continue with GitHub** |
| Neon | Production database | neon.tech, using **Continue with GitHub** |
| Cloudinary | Media | ✅ already configured |
| Resend | Email | ✅ already configured |

---

## Step 1 — Final local checks

Make sure everything still builds before you publish. Your local database must be running, so start `npm run db:dev` in another terminal first.

```powershell
npm run typecheck
```
```powershell
npm run lint
```
```powershell
npm run build
```

All three should finish without errors.

---

## Step 2 — Commit and push the code to GitHub

So far only the very first commit is on GitHub. Everything built since then is still local.

**2.1 Check that no secrets will be committed.** Run:

```powershell
git status
```

`.env`, `.pgdata/` and `src/generated/` must **not** appear in the list. They're excluded by `.gitignore`. `.env.example` *should* appear, because it contains no secrets.

**2.2 Commit and push:**

```powershell
git add -A
```
```powershell
git commit -m "Full-stack portfolio: database, CMS, multi-page site, homepage redesign"
```
```powershell
git push origin main
```

Refresh `https://github.com/alaryx/aditya_portfolio` and confirm the files are there. Click into the repository and check that there is **no** `.env` file.

> The repository can be public: it contains no passwords or keys. Making it public also lets recruiters read the code.

---

## Step 3 — Create the production database (Neon)

Your local database lives only on your computer. Production needs its own.

1. In Neon, click **New project**.
2. **Name:** `portfolio`. **PostgreSQL version:** 17. **Region:** pick the one closest to you, for example **AWS Asia Pacific (Mumbai)**. Remember it; you'll match it in Vercel later.
3. When the project is created, open **Connect** (or **Connection details**). You need **two** connection strings:
   - **Pooled**: toggle *Connection pooling* **on**. The host name contains `-pooler`. This is your **`DATABASE_URL`**, used by the running website.
   - **Direct**: toggle *Connection pooling* **off**. This is your **`DIRECT_URL`**, used only for migrations.
4. Both should end in `?sslmode=require`. Keep them somewhere private, such as a password manager. **Never commit them.**

---

## Step 4 — Set up the production database from your computer

This creates the tables, loads your content and creates your admin login in the **production** database.

**Use a fresh PowerShell window.** Variables set this way apply only to that window and take priority over your local `.env`, so your local setup is untouched.

**4.1 Point this window at production.** Paste your own two strings between the quotes:

```powershell
$env:DATABASE_URL="postgresql://...-pooler.../neondb?sslmode=require"
$env:DIRECT_URL="postgresql://.../neondb?sslmode=require"
```

**4.2 Create the tables:**

```powershell
npx prisma migrate deploy
```

You should see `All migrations have been successfully applied.`

**4.3 Load your content** (profile, projects, skills, experience, education, certifications, achievements, leadership):

```powershell
npm run db:seed
```

**4.4 Create your administrator account.** Your local `.env` contains a *test* admin (`admin@portfolio.test`). The first line below blanks it out for this window, so the script asks you for real details instead:

```powershell
$env:ADMIN_EMAIL=""; $env:ADMIN_NAME=""; $env:ADMIN_PASSWORD=""
```
```powershell
npm run admin:create
```

Enter **your real email**, your name, and a **strong password of 12+ characters**. The password is visible while you type, so make sure nobody is looking at your screen. Only a secure hash is stored. As a safety net, the script refuses to create a `.test` address on a remote database.

**4.5 Close this PowerShell window** so the production connection strings don't linger.

> Need to reset your password later? Repeat 4.1 and 4.4 with the same email.

---

## Step 5 — Generate a production secret

Production needs its own `AUTH_SECRET`. Don't reuse the one in your local `.env`.

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
```

Copy the output somewhere private. You'll paste it into Vercel in the next step.

---

## Step 6 — Deploy on Vercel

**6.1 Import the project.**

1. In Vercel, click **Add New… → Project**.
2. Choose **`alaryx/aditya_portfolio`** and click **Import**.
3. **Framework preset:** Next.js (detected automatically).
4. **Root directory:** leave as is (the repository root *is* the project).
5. **Build and output settings:** leave the defaults. The project has a `vercel-build` script that Vercel runs automatically. It applies database migrations (`prisma migrate deploy`) and then builds.

**6.2 Add the environment variables.** Open **Environment Variables** on the same screen and add each one. Set them for **Production**; see the note on Preview below.

| Name | Value |
| --- | --- |
| `DATABASE_URL` | Neon **pooled** string (Step 3) |
| `DIRECT_URL` | Neon **direct** string (Step 3) |
| `AUTH_SECRET` | The value from Step 5 |
| `NEXT_PUBLIC_SITE_URL` | `https://aditya-portfolio.vercel.app` for now. Use your real project URL from Vercel and update it in Step 8. |
| `CLOUDINARY_CLOUD_NAME` | Same as your local `.env` |
| `CLOUDINARY_API_KEY` | Same as your local `.env` |
| `CLOUDINARY_API_SECRET` | Same as your local `.env` |
| `RESEND_API_KEY` | Same as your local `.env` |
| `CONTACT_TO_EMAIL` | Same as your local `.env` (the inbox that receives messages) |
| `CONTACT_FROM_EMAIL` | **Leave empty for now.** It's set in Step 9. |

❌ **Do not add** `ADMIN_EMAIL`, `ADMIN_NAME` or `ADMIN_PASSWORD` to Vercel. They're only for local scripts and tests.

> **About Preview deployments:** every branch push creates a Preview deployment. If Preview also had `DATABASE_URL`, preview builds would run migrations against your **live** database. Keeping these variables **Production-only** is the safe choice: previews of other branches won't build, which is fine for a personal site. If you later want working previews, create a separate Neon *branch* and give Preview its own URLs.

**6.3 Match the server region to the database.** After the project is created, go to **Settings → Functions → Function Region** and choose the region nearest your Neon region, for example **Mumbai (bom1)** for AWS Mumbai. This keeps database round-trips fast.

**6.4 Deploy.** Click **Deploy**, or **Deployments → Redeploy** if you changed the region afterwards. The build connects to the database to pre-render pages, which is why the variables must exist before building.

When it finishes, Vercel shows your live URL. If `NEXT_PUBLIC_SITE_URL` doesn't match it exactly, correct the variable and redeploy.

> **Any time you change an environment variable in Vercel, you must redeploy** for it to take effect.

---

## Step 7 — Check the live site

Go through this list on the live URL:

- [ ] Home page loads, the hero animation plays, and the left section rail tracks scrolling (on a wide screen).
- [ ] `/projects`, a project page, `/experience`, `/skills`, `/resume` and `/contact` all show your content.
- [ ] Ctrl + K opens search, and searching "react" finds results.
- [ ] `/admin` redirects to the login page. Sign in with the account from Step 4.4.
- [ ] In **Admin → Achievements**, edit a description, save, and open the public page. The change is visible immediately. Then change it back.
- [ ] In **Admin → Media library**, upload a small image. It appears, and you can delete it.
- [ ] In **Admin → Profile & resume**, upload your resume PDF. The **Download PDF** button appears on `/resume`.
- [ ] Send yourself a message from `/contact`. It appears in **Admin → Messages**, and an email arrives.
- [ ] `/sitemap.xml` lists your pages, and `/robots.txt` blocks `/admin`.
- [ ] Draft projects (HackRepo, SIH) are **not** reachable publicly.

---

## Step 8 — Connect a custom domain (optional, recommended)

1. Buy a domain from Vercel (**Domains → Buy**), Cloudflare, Namecheap or similar, for example `adityakumarsingh.dev`.
2. In Vercel, open **Project → Settings → Domains → Add** and enter the domain.
3. If you bought it elsewhere, Vercel shows the DNS records to add at your registrar: usually an **A** record for the root and a **CNAME** for `www`. Add them and wait for Vercel to show **Valid Configuration**. This can take minutes to a few hours.
4. Update **`NEXT_PUBLIC_SITE_URL`** to `https://yourdomain.com` and **redeploy**. This value feeds canonical URLs, the sitemap and social previews.

---

## Step 9 — Set up a proper email sender (Resend)

Right now, notifications come from Resend's shared test address `onboarding@resend.dev`. That works only because they go to the email you signed up to Resend with. Resend intends that address for testing, so give the site its own sender once you have a domain:

1. In Resend, open **Domains → Add Domain** and enter your domain. Resend suggests a subdomain such as `mail.yourdomain.com`, which keeps email reputation separate from your main domain.
2. Add the DNS records Resend shows (SPF/MX and DKIM `TXT` records) at your DNS provider, which is Vercel if you bought the domain there.
3. Click **Verify** and wait until the status is **Verified**.
4. In Vercel, set **`CONTACT_FROM_EMAIL`** to an address on that domain, for example `Portfolio <hello@mail.yourdomain.com>`. Then **redeploy**.
5. Send a test message from `/contact`. If it fails, open **Vercel → Project → Logs** and look for a line starting with `[email] Resend rejected` for the exact reason.

> Don't use a Gmail address as the sender. Resend refuses domains you haven't verified, which is exactly what happened locally earlier.

---

## Step 10 — Help search engines find you

1. Open Google Search Console (search.google.com/search-console) and add your domain.
2. Verify ownership. The **Domain** method uses a DNS `TXT` record.
3. Under **Sitemaps**, submit `https://yourdomain.com/sitemap.xml`.
4. Add the live URL to your GitHub profile, LinkedIn and resume.

---

## After launch: day-to-day workflow

| You want to… | Do this |
| --- | --- |
| Edit content (projects, skills, experience, resume…) | Sign in at `/admin`. Changes are live immediately, with no redeploy needed. |
| Change code or design | Edit locally, test with `npm run dev`, then `git push`. Vercel deploys `main` automatically. |
| Change the database schema | Edit `prisma/schema.prisma` locally, run `npm run db:migrate -- --name describe-change`, commit the new folder in `prisma/migrations`, then push. The deploy applies the migration automatically. |
| Upload media | Use the admin dashboard. Files go to Cloudinary. |
| Back up data | Neon keeps restore history on every plan. Check your plan's retention under **Project → Settings**. |

Things **not** to do in production:

- Don't run `npm run db:seed` with `SEED_OVERWRITE=1` against production. It resets seeded content and undoes your dashboard edits.
- Don't run `npm run db:dev`, `npm test` or `npm run test:e2e` against production. Those are for your local machine.

CI: every push to `main` also runs the GitHub Actions workflow (`.github/workflows/ci.yml`), which typechecks, lints, builds and tests against a temporary database. Check the **Actions** tab on GitHub.

---

## Security checklist

- [ ] `.env` is not on GitHub (Step 2.1).
- [ ] Production uses its **own** `AUTH_SECRET` (Step 5).
- [ ] The admin account uses your real email and a strong password (Step 4.4).
- [ ] `ADMIN_*` variables are **not** set in Vercel.
- [ ] Database variables are Production-only in Vercel.
- [ ] If a key is ever exposed (pasted publicly, committed by mistake), **rotate it**: regenerate it in Cloudinary, Resend or Neon, update Vercel and redeploy. For `AUTH_SECRET`, a new value signs everyone out, which is the intended effect.

---

## Troubleshooting

| Symptom | Likely cause and fix |
| --- | --- |
| Build fails with `Can't reach database server` / `P1001` | `DATABASE_URL` / `DIRECT_URL` missing or wrong in Vercel, or set for a different environment. Check the values (including `?sslmode=require`) and that they're enabled for **Production**. |
| Build fails during `prisma migrate deploy` | `DIRECT_URL` is wrong or points at the pooled host. Use the **non-pooled** string. |
| Pages build but show no content | Step 4.3 (seed) wasn't run against the production database. |
| Can't sign in at `/admin` | Step 4.4 not done on production, wrong password, or `AUTH_SECRET` missing in Vercel. Reset the password by repeating 4.1 and 4.4. |
| "Too many sign-in attempts" | 5 failed attempts lock that account for 15 minutes. Wait, or reset the password (4.4). |
| Uploads say "Cloudinary isn't configured" | Cloudinary variables missing in Vercel, or you didn't redeploy after adding them. |
| Contact form says the email couldn't be delivered | The message is still saved in **Admin → Messages**. Check Vercel logs for `[email] Resend rejected…` and see Step 9. |
| Old content shows after an edit | Reload the page. Content refreshes on the next request after a save. |
| Social previews or canonical URLs show `localhost` | `NEXT_PUBLIC_SITE_URL` not updated. Fix it and redeploy (Step 8.4). |
