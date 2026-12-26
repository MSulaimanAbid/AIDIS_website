# AIDIS website — deployment guide

How to put the site live on Vercel with Neon Postgres, and what must exist
first. Nothing here has been run against production yet. Every step that
touches production needs the owner's approval.

## 1. Before the first deploy (blockers)

| #   | Item                                    | Why it blocks                                                                                                                                                               | Owner                                   |
| --- | --------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------- |
| 1   | Production domain                       | `APP_ORIGIN` sets canonical links, the sitemap, Open Graph URLs and HSTS. Without it every page points at localhost                                                         | Owner                                   |
| 2   | Mail provider (Resend)                  | `MAIL_PROVIDER` only supports `console` today, and the env check refuses `console` when `APP_ENV=production`. A Resend mailer must be written and a sending domain verified | Owner (account, domain) then dev (code) |
| 3   | Clerk production instance               | Production refuses `pk_test_`/`sk_test_` keys. Create the instance, add the domain's DNS records, keep restricted sign-up and required MFA                                  | Owner                                   |
| 4   | Final privacy text and retention period | `/privacy` is a draft and noindex. The "To confirm" items must be answered                                                                                                  | Owner (legal review)                    |
| 5   | Worker host                             | The notification worker is a long-running Node process; Vercel functions cannot run it. It also deletes rate-limit rows (which hold IP addresses) after one day             | Owner picks a host                      |
| 6   | Monitoring                              | `MONITORING_DSN` is read but no provider is connected                                                                                                                       | Owner picks a provider                  |

## 2. Environment variables (Vercel → Project → Settings → Environment Variables)

Set these for **Production** only. Never commit values; `.env.local` stays local.

| Variable                                                         | Production value                                                                         |
| ---------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| `APP_ENV`                                                        | `production` (anything else sends `noindex` on every page and a disallow-all robots.txt) |
| `APP_ORIGIN`                                                     | `https://<domain>` (https is required for HSTS)                                          |
| `DATABASE_URL`                                                   | Neon **pooled** URL, branch `production`                                                 |
| `DATABASE_URL_UNPOOLED`                                          | Neon **direct** URL (migrations only)                                                    |
| `SESSION_SECRET`                                                 | New random value, 32+ characters, never reused from development                          |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` / `CLERK_SECRET_KEY`         | Clerk production instance (`pk_live_` / `sk_live_`)                                      |
| `MAIL_PROVIDER` / `MAIL_PROVIDER_API_KEY` / `MAIL_FROM`          | Resend, once the mailer exists                                                           |
| `INQUIRY_NOTIFICATION_TO`                                        | Staff inbox that receives inquiry notifications                                          |
| `NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN` / `NEXT_PUBLIC_POSTHOG_HOST` | PostHog project 833797, US cloud (cookieless mode is set in the project)                 |
| `MONITORING_DSN`                                                 | When a provider is chosen                                                                |

Must **not** be set in production: `DEV_LOGIN_ENABLED`, `CLERK_DISABLED`. The
env check refuses both.

The worker host needs the same `APP_ENV`, `APP_ORIGIN`, `DATABASE_URL`,
`SESSION_SECRET`, `MAIL_*` and `INQUIRY_NOTIFICATION_TO` values.

## 3. Deploy steps

1. CI is green on `main` (`.github/workflows/ci.yml`: lint, types, format, unit, integration, build, e2e).
2. Apply migrations to Neon `production` from a trusted machine:
   `DATABASE_URL_UNPOOLED=<direct url> npm run db:migrate`
   (`neon env pull` / `neon deploy` overwrite `DATABASE_URL` in `.env.local`; re-comment it afterwards.)
3. Create staff accounts in the Clerk production dashboard, then register them with `npm run staff`
   against production. `db:seed` refuses to run outside development.
4. Deploy on Vercel (preview first, then promote).
5. Start the worker on its host with `npm run worker`.
6. Point DNS at Vercel and add the domain in Vercel and Clerk.

## 4. Checks after deploy

- `GET /api/health` returns `200 {"status":"ok"}`. It returns 503 if the database is unreachable. Point uptime monitoring here.
- `/robots.txt` allows crawling and lists `https://<domain>/sitemap.xml`.
- The sitemap lists 13 pages with the real domain. `/thank-you` and `/privacy` are not in it.
- Response headers include `Strict-Transport-Security` and do **not** include `X-Robots-Tag`.
- An unknown address like `/work/does-not-exist` returns 404, not 200.
- Send one real brief from `/contact`. It should land on `/thank-you?ref=AID-…`, appear in `/admin/inquiries`,
  and send one staff email through the worker.
- Staff sign-in needs MFA; a non-staff Clerk account sees the "not authorised" page.
- Share a page link in a chat app to check the preview image.
- Submit the sitemap in Google Search Console (owner).

## 5. Backups and rollback

- Database: Neon point-in-time restore (check the plan's history window). Before a risky migration, create a Neon branch as a snapshot.
- App: Vercel → Deployments → promote the previous deployment.
- Migrations only move forward. To undo one, write a new migration.
