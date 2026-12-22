# AIDIS — AI & Data Intelligence Studio website

Marketing site, interactive sample workflows, inquiry intake and private staff inbox for AIDIS,
a technology studio based in Pakistan.

> **Status:** Phases 1–5 complete; Phase 6 (delivery) in progress. Staff sign in with **Clerk**
> (invitation only, two-step verification required). The mail provider (Resend) is not wired yet:
> `console` logs instead of sending.

## Stack

| Concern         | Choice                                                                     |
| --------------- | -------------------------------------------------------------------------- |
| App framework   | Next.js 16 (App Router, Cache Components) · React 19 · TypeScript (strict) |
| Styling         | Tailwind CSS 4 · Inter via `next/font` (self-hosted at build)              |
| Validation      | Zod — one schema shared by browser and server                              |
| Database        | PostgreSQL 17 (`pg` driver, plain SQL migrations)                          |
| Background jobs | Separate Node.js worker process (outbox → email notifications)             |
| Quality         | ESLint · Prettier · Vitest · Playwright + axe · GitHub Actions CI          |

## Requirements

- Node.js 24 or newer
- Docker (for the local PostgreSQL database)

## Getting started

```bash
npm ci
cp .env.example .env.local     # then edit values; never commit .env.local
npm run db:up                  # start local PostgreSQL in Docker
npm run db:migrate             # apply db/migrations
npm run db:seed                # dev only: staff dev:owner / dev:member
npm run dev                    # http://localhost:3000
npm run worker                 # second terminal: notification worker
```

### Database (Neon)

Production PostgreSQL is Neon (project linked by `neon init`; settings in [neon.ts](neon.ts), region
AWS Singapore). `neon env pull` writes `DATABASE_URL` (pooled `-pooler` host — used by the site and
worker) and `DATABASE_URL_UNPOOLED` (direct — used only by `npm run db:migrate`, whose advisory lock
needs a session). The app uses `pg` with `attachDatabasePool` from `@vercel/functions`, per Neon's
guidance for Vercel. `npm run db:seed` refuses any non-local database, so development identities
never reach Neon.

### Staff sign-in (Clerk)

Staff sign in at `/admin/sign-in` with Clerk. Clerk runs only on `/admin` pages; public pages load
none of its code. Access needs **both** a Clerk account and an active staff record here:

1. Invite the person in the Clerk dashboard (sign-ups are restricted to invitations).
2. After they accept and set up two-step verification, copy their user ID (`user_…`) from
   Clerk → Users and run `npm run staff -- add user_… owner "Their Name"` (or `member`).
3. `npm run staff -- list` shows staff; `npm run staff -- deactivate user_…` removes access
   (their history stays).

Sessions that have not passed a second factor are refused with instructions. Staging and
production refuse to start without Clerk keys, and production only accepts `pk_live_`/`sk_live_`.

For local work without Clerk, set `APP_ENV=development` and `DEV_LOGIN_ENABLED=true` (optionally
`CLERK_DISABLED=true`) to use the seeded development identities. The app refuses development
sign-in in any other environment; the automated tests always use it and never contact Clerk.

### Analytics (PostHog, cookieless)

Set `NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN` (the project token, `phc_…`) to turn analytics on; empty means off.
PostHog loads only on public pages, after the page is idle, through this site's `/ingest` path
(no third-party script host, no cookies or browser storage). Events: page views, `service_view`,
`demo_open`, `contact_start`, `inquiry_created` — properties are slugs only, never form content.
Automated browsers and Do Not Track send nothing. Cookieless mode must also be enabled in the
PostHog project settings, otherwise PostHog drops the events. See [lib/analytics.ts](lib/analytics.ts).

## Scripts

| Script                                 | Purpose                                                                                                               |
| -------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `npm run dev`                          | Development server                                                                                                    |
| `npm run build` / `npm start`          | Production build / serve it                                                                                           |
| `npm run lint`                         | ESLint                                                                                                                |
| `npm run typecheck`                    | TypeScript, no emit                                                                                                   |
| `npm run format` / `format:check`      | Prettier write / verify                                                                                               |
| `npm test` / `test:watch`              | Vitest unit tests                                                                                                     |
| `npm run test:e2e`                     | Playwright browser + axe tests (builds must exist: run `npm run build` first; first time: `npm run test:e2e:install`) |
| `npm run db:up` / `db:down`            | Start / stop local PostgreSQL                                                                                         |
| `npm run db:migrate` / `db:seed`       | Apply SQL migrations / insert development staff (refuses outside development)                                         |
| `npm run staff -- add/deactivate/list` | Give or remove inbox access for a Clerk user (`user_…`) and set their role                                            |
| `npm run worker`                       | Notification worker (separate process)                                                                                |
| `npm run perf`                         | Lab performance baseline against a running server (`BASE_URL`, default `http://localhost:3000`)                       |
| `npm run test:integration`             | Vitest against a real PostgreSQL `aidis_test` database (created and migrated automatically)                           |

Browser tests use their own `aidis_e2e_test` database, reset before every run, and start the app with
test-only settings (see `playwright.config.ts`). Both test databases require `npm run db:up`.

## Project structure

```
app/                 Routes, layouts, loading/error/not-found states, metadata, API route handlers
components/
  layout/            Header, footer, skip link, containers
  ui/                Buttons, links, fields, cards, status labels, dialogs, alerts
  sections/          Homepage and page sections (hero, services, process, pilot…)
  demos/             Browser-only sample workflows (fictional data, never sent to the server)
content/             Versioned service and project records + schema validation
lib/                 Shared, browser-safe code (validation schemas, utilities)
  server/            Server-only code (env, database, auth, rate limiting) — imports `server-only`
db/migrations/       SQL migrations
worker/              Outbox polling and notification delivery
tests/unit/          Vitest unit tests
tests/integration/   Vitest tests against PostgreSQL (inquiries, inbox, worker)
tests/e2e/           Playwright browser, keyboard and axe accessibility tests
public/brand/        Official logo (unmodified)
```

## Conventions

- **Server first.** Pages are Server Components; client components are limited to the menu, demos
  and form feedback.
- **Secrets stay on the server.** Read configuration only through `lib/server/env.ts`. Never prefix a
  secret with `NEXT_PUBLIC_`. Anything under `lib/server/` imports `server-only`, so a client import
  fails the build.
- **Content lives in `content/`.** Index and detail pages are generated from the same records; no
  copy is duplicated between pages.
- **No invented facts.** Company information, projects and evidence come only from approved sources.
  Demo data is fictional and labelled as such in every state.
- **Accessibility target:** WCAG 2.2 AA, reduced-motion support, keyboard-complete.
- Next.js 16 renamed Middleware to `proxy.ts`. Read `node_modules/next/dist/docs/` before using an
  unfamiliar API (see `AGENTS.md`).

## Environment variables

Build once per environment: `APP_ORIGIN` (canonical URLs, sitemap, share images) and `APP_ENV` are read
at **build** time as well as at run time. Only a build with `APP_ENV=production` is indexable (robots.txt
allows crawling, HSTS is sent on https); every other build sends `X-Robots-Tag: noindex` and a
disallow-all robots.txt.

See [`.env.example`](.env.example) for every variable with a description. All are server-only.

## Delivery phases

1. ✅ Project setup
2. ✅ Brand and design system
3. ✅ Frontend pages and interactive demos
4. ✅ Backend: PostgreSQL, inquiry API, auth, inbox, notification worker
5. ✅ Testing, accessibility and performance
6. Final delivery and deployment documentation

## Design system

Every page, including the staff inbox, uses one dark language: near-black foundation, purple light from
the edges, white headlines, lavender accents. Tokens live in `app/globals.css` (`@theme`); use the
Tailwind utilities they generate rather than raw hex values.

| Token                                | Value                 | Use                                                             |
| ------------------------------------ | --------------------- | --------------------------------------------------------------- |
| `night`                              | `#08060D`             | Page background                                                 |
| `night-900`                          | `#10091B`             | Secondary background: alternate sections, footer                |
| `surface` / `surface-2`              | `#130C20` / `#1B1229` | Cards and panels / form fields and hovered cards                |
| `deep`                               | `#16002F`             | Brand atmosphere (dark purple panels)                           |
| `primary`                            | `#6B35A8`             | Fills, glows and the header button — never text on dark (2.6:1) |
| `lavender`                           | `#B99AFF`             | Links, eyebrows, accents, focus ring                            |
| `muted` / `on-night-muted`           | `#B9B2C5`             | Secondary text                                                  |
| `ink`                                | `#F4F1F8`             | Body text                                                       |
| `line` / `line-strong`               | white 9% / `#76708A`  | Hairlines / field borders                                       |
| `warning-*`, `success-*`, `danger-*` | —                     | Dark status colours, always paired with an icon and text        |

The light-era names (`ink`, `muted`, `line`, `lavender-50/100`) still exist but resolve to dark values.

- **Type:** headings in DM Sans (medium weight), body in Inter, both self-hosted by `next/font`. Sizes:
  `text-hero` (72/74), `text-display` (64/68), `text-headline` (56/62), `text-title` (40/48),
  `text-subtitle`, `text-lead` (20/30), `text-body` (18/28), `text-label` (16/22).
- **Layout and spacing:** `container-site` is at most 1280px wide with 20/32/48px side margins (80px at
  1440px); sections use 80px (mobile) / 96px vertical padding; cards 24–32px padding, 24px grid gaps;
  `measure` (~65ch) for paragraphs. Corners: `rounded-control` 10px (buttons, fields), `rounded-card` 16px,
  `rounded-panel` 24px.
- **Header:** a compact 64px bar (`Header`), transparent at every scroll position: logo left, purple
  "Discuss a project" right, and Home · About · Services · Work centred in a floating glass capsule
  (`.nav-glass`). A purple-to-black pill (`nav-pill`) sits behind the current page's link; it slides to a
  hovered or focused link and glides to the new link on navigation (`NavLinks`, no animation library).
- **Page background:** one shared layer (`.page-backdrop` in `SiteChrome`) carries the purple edge light;
  first screens and sections are transparent, so the light fades into the page with no hard edges.
- **Buttons:** `primary` (white), `secondary` (lavender-tinted), `lavender`, `accent` (purple, header only);
  sizes `sm`/`md`/`lg`, all at least 44px tall.
- **Surfaces:** `on-night` sets the dark background, text and lavender focus ring; `stage-light` adds
  purple edge light; `glass` / `glass-soft` are translucent panels and chips; `text-sheen` is the
  white-to-grey headline gradient.
- **First screens:** every page opens with `Stage` (`components/layout/Stage.tsx`) — from 1024px it fills
  the viewport, with an optional horizon arc (`arc`) and a `footer` slot. `PageHeader` builds the standard
  page opening on top of it.
- **Motion:** 200ms hover transitions; `stage-stagger` and `reveal-line` run once on load;
  `RevealObserver` reveals sections on scroll. Route changes use React `<ViewTransition>` via
  `PageTransition` (wrap each page, not a layout). Everything is neutralised under
  `prefers-reduced-motion`.
- **Components:** `components/ui` — `Button`/`ButtonLink`/`TextLink`, `Card`/`LinkCard`, `StatusLabel`,
  `Alert`, `TextField`/`TextAreaField`/`SelectField`, `Section`/`SectionHeading`/`Eyebrow`, `Icon`.
  Layout: `Header`, `NavLinks`, `MobileMenu` (native modal `<dialog>`), `Footer`, `Logo`, `SkipLink`, `Stage`.
- Don't pass display utilities (`hidden`, `block`) to `ButtonLink`; wrap it instead. `cn()` joins classes
  without merging, so add a prop rather than passing a conflicting class. Write `backdrop-filter` without
  the `-webkit-` copy — the CSS optimiser drops the standard property when both are present.
- A development-only reference page is at `/styleguide` (404 in production).

## Routes

| Route                            | Content source                                                                              |
| -------------------------------- | ------------------------------------------------------------------------------------------- |
| `/`                              | Hero + order review demo, problem links, services, sample workflows, paid pilot, invitation |
| `/services`, `/services/[slug]`  | `content/services.ts` (5 records; slugs `ai`, `software`, `web`, `analytics`, `automation`) |
| `/work`, `/work/[slug]`          | `content/projects.ts` (detail pages only for `kind: "published"` records)                   |
| `/about`, `/contact`, `/privacy` | Page files; facts from `lib/site.ts`                                                        |

Content records are validated by `content/schema.ts` when they load, so an invalid record fails the build.

## Interactive demos

All demo data is fictional, labelled “Sample data · Fictional prototype” in every state, and processed
only in the browser. Business rules live in `lib/demos/` as pure functions with unit tests.

| Demo                       | Where                             | Rules                                                                                                                                                                       |
| -------------------------- | --------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Order payment review (COD) | Home hero, `/services/automation` | Roadmap §5.3 fixture: 12 orders, expected PKR 16,500, received PKR 14,000, PKR 500 short on #1042, PKR 2,000 unverified on #1043 (never “lost”); duplicates → manual review |
| BookFlow                   | `/work/bookflow`                  | Repeated order reference blocked; missing cover pauses before simulated printing                                                                                            |
| Retail analytics           | `/work/retail-analytics`          | 72 deterministic orders, city/channel filters, delivered vs returns, CSV export (formula-injection safe)                                                                    |
| ScentHunt                  | `/work/scenthunt`                 | 8 blends; family +3, occasion +2; over-limit blends rank last and never top; ties → lower price                                                                             |

## Backend

**Inquiry intake** — `POST /api/inquiries` (JSON, `Idempotency-Key` header) and a server action for
browsers without JavaScript share `lib/server/inquiries.ts`:

| Response    | When                                                                                     |
| ----------- | ---------------------------------------------------------------------------------------- |
| 201         | Stored. Inquiry, `created` activity and a pending notification commit in one transaction |
| 200         | Same key and same body already stored — original reference returned                      |
| 409         | Same key, different body                                                                 |
| 422         | Field errors (shared Zod schema)                                                         |
| 429         | More than 5 new inquiries per 10 minutes from one address (`Retry-After`)                |
| 400/413/415 | Missing/invalid key, body over 16 KB, not JSON                                           |
| 503         | Database unavailable                                                                     |

A hidden honeypot field silently drops bots. Retries never consume rate-limit budget.

**Staff inbox** (`/admin`) — signed, httpOnly session cookie scoped to `/admin` (8 hours); role and
active status are re-read from the database on every request. Members and owners can change stage,
owner, next action and add notes; only owners can retry an exhausted notification or delete an
inquiry. Every change is version-checked (a stale tab cannot overwrite a newer change) and written to
the activity timeline in the same transaction. Mutations also check that the request comes from the
site's own origin. Times are shown in Pakistan time (PKT).

**Notification worker** (`worker/index.ts`) — claims due outbox events with row locks and a 2-minute
lease, sends an email containing only the reference, service, time and inbox link (never the visitor's
details), retries after 1, 5, 30 and 120 minutes, then marks the event exhausted, flags it in the inbox
and logs an `ALERT_` line. It also records a heartbeat and alerts when work waits more than 15 minutes.

`/admin` and `/api` responses send `Cache-Control: no-store` and `X-Robots-Tag: noindex`. Every response
sends a Content-Security-Policy and other security headers (see `next.config.ts`).

## Quality

The quality report — security checklist, accessibility report and performance baseline — is in
[`docs/quality-report.md`](docs/quality-report.md). Browser tests run in Chromium (1440, 768 and 390 px),
Firefox, WebKit (desktop Safari engine) and an iPhone profile.

## Content awaiting founder approval

- **Service detail copy** (opening question, example, inputs, output, exclusions) in `content/services.ts` —
  drafted from the profile's one-line service descriptions. Titles and summaries are verbatim.
- **Project write-ups** for BookFlow, Retail analytics and ScentHunt describe the fictional prototypes only.
- **Demo fixtures** for BookFlow, Retail analytics and ScentHunt were written for this site (the profile
  gives only a one-line description of each).
- **Job Skill Gap Analyzer, SENTINEL, AIOps Monitoring & Incident Intelligence** are listed by name and
  status only until details and evidence permissions are approved.
- **Team details** are omitted from About until approved.
- **Privacy page** is a visible draft (not indexed) until hosting, email, analytics and retention decisions are made.
