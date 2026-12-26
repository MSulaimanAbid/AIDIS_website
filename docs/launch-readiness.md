# AIDIS website — pre-launch audit report (27 December 2026)

Statuses: **PASS** checked and fine · **FIXED** was wrong, fixed and re-tested · **FAIL** still wrong ·
**BLOCKED** needs a decision, account or access from the owner · **NOT TESTED** not checked.

**Verdict: not ready for launch.** The code builds and the tests pass, but six owner items block a
production deploy (section 1). See [deployment.md](deployment.md) for the steps once they are done.

## 1. Blockers

| Item                                  | Status  | What is needed                                                                                                                       |
| ------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| Production domain / `APP_ORIGIN`      | BLOCKED | A domain. Until then canonical links, the sitemap and share links point at localhost                                                 |
| `APP_ENV=production` on the live site | BLOCKED | Set in Vercel. Without it every page is noindex and robots.txt disallows everything                                                  |
| Mail provider                         | BLOCKED | Only a `console` mailer exists, and production refuses it. Needs a Resend account and a verified domain, then a Resend mailer (code) |
| Clerk production instance             | BLOCKED | Create it, add DNS records, use `pk_live_`/`sk_live_` keys                                                                           |
| Privacy policy                        | BLOCKED | Draft (noindex). Needs a legal review, a retention period and answers to the "To confirm" items                                      |
| Worker host                           | BLOCKED | The notification worker can't run on Vercel. It also deletes rate-limit rows (IP addresses) after one day                            |
| Monitoring                            | BLOCKED | No provider chosen. `/api/health` is ready for uptime checks                                                                         |
| Contact address                       | BLOCKED | Confirm the Gmail address is the one to publish                                                                                      |

## 2. Results by area

### SEO

| Check                                                                                           | Status                                                                                                        |
| ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| 13 sitemap pages return 200 with unique titles, descriptions and canonical links                | PASS                                                                                                          |
| Unknown `/services/*` and `/work/*` addresses returned 200 on the first visit (soft 404)        | FIXED: `proxy.ts` returns 404 before streaming; e2e and curl verified                                         |
| Organization and WebSite structured data, from site facts only (no ratings, reviews or address) | FIXED: added on the homepage; unit and e2e tested                                                             |
| robots.txt and sitemap logic; noindex off only when `APP_ENV=production`                        | PASS (code and non-production behaviour). Production output: NOT TESTED, blocked by the mail/Clerk env checks |
| `/thank-you` noindex and not in the sitemap; `/privacy` noindex while a draft                   | PASS                                                                                                          |
| 0 broken internal links (20 checked)                                                            | PASS                                                                                                          |

### Social sharing

| Check                                                                                     | Status     |
| ----------------------------------------------------------------------------------------- | ---------- |
| og:title, description, type, url, image (1200×630) and twitter:card on every sitemap page | PASS (e2e) |
| `/privacy` had no share image                                                             | FIXED      |

### Security

| Check                                                                                                        | Status                                                |
| ------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------- |
| CSP and security headers; HSTS in production over https                                                      | PASS (code). Production headers: NOT TESTED (blocked) |
| Inquiry API: validation, 16 KB cap, idempotency, honeypot, rate limit of 5 per 10 minutes, parameterized SQL | PASS                                                  |
| `npm audit` 0 vulnerabilities after minor updates                                                            | PASS                                                  |
| No secrets in the repo or its history; env check refuses dev sign-in and test Clerk keys in production       | PASS                                                  |

### Forms and backend

| Check                                                                                            | Status                 |
| ------------------------------------------------------------------------------------------------ | ---------------------- |
| Successful brief → `/thank-you?ref=AID-…` (JavaScript); confirmation in place without JavaScript | FIXED (new)            |
| Failed save never shows success; the thank-you page only confirms a well-formed reference        | PASS (e2e outage test) |
| Deleting an already-deleted inquiry                                                              | FIXED earlier          |
| `/api/health` (200 ok / 503 when the database is down)                                           | FIXED (new)            |
| Integration tests against Postgres: 18 of 18                                                     | PASS                   |

### Analytics and privacy

| Check                                                                                                                                           | Status                              |
| ----------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------- |
| PostHog cookieless only, no GA4. No consent banner: no analytics cookies are set. Only a sessionStorage intro flag and staff-only Clerk cookies | PASS (owner decision)               |
| Privacy page now describes what is actually collected, the providers and the IP kept for rate limiting                                          | FIXED (draft). Final text BLOCKED   |
| Whether PostHog stores visitor IPs or locations                                                                                                 | BLOCKED: check the project settings |

### Performance (Lighthouse 12, local production build)

| Page             | Mobile perf | LCP   | TBT    | Desktop perf |
| ---------------- | ----------- | ----- | ------ | ------------ |
| `/`              | 86          | 3.3 s | 260 ms | 100          |
| `/services`      | 77          | 3.2 s | 580 ms | 93           |
| `/work/bookflow` | 78          | 3.3 s | 550 ms | 98           |
| `/contact`       | 80          | 3.5 s | 420 ms | 99           |

Accessibility and best practices scored 100 on every run. SEO showed 69 only because the local build is
non-production (noindex).

CLS is about 0. Status: **FAIL (mobile)**. The mobile LCP is over the 2.5 s target. On the hero pages
the LCP element is the typed sentence, and 86% of LCP is render delay waiting for scripts. Mobile TBT is
also high on service, project and contact pages. Desktop: PASS.

### Responsiveness and accessibility

| Check                                                                                                                        | Status          |
| ---------------------------------------------------------------------------------------------------------------------------- | --------------- |
| 13 pages at 375, 390, 768, 1366 and 1920 px: no page-level horizontal overflow, no console errors                            | PASS            |
| axe (WCAG 2.2 AA) on all 65 page/width combinations: 0 violations                                                            | PASS            |
| Wide content scrolls inside its own container (retail table, About card rail)                                                | PASS (intended) |
| About hero illustration labels render at 6–7 px (decorative window; same facts are in the page text and the accessible name) | FAIL (minor)    |
| Keyboard: FAQ rows, contact briefs, menu, focus rings, reduced motion                                                        | PASS (e2e)      |

### Content and trust

| Check                                                                                        | Status                        |
| -------------------------------------------------------------------------------------------- | ----------------------------- |
| No invented clients, statistics, reviews or ratings; prototypes labelled with fictional data | PASS                          |
| FAQ (6 questions) added                                                                      | FIXED (approved by the owner) |

### Code quality and CI

| Check                                                                                          | Status                  |
| ---------------------------------------------------------------------------------------------- | ----------------------- |
| Lint, type check, unit tests (65)                                                              | PASS                    |
| `format:check`: `.vscode/extensions.json` (tracked) was unformatted, so CI failed at this step | FIXED (whitespace only) |
| Full e2e across six browsers                                                                   | PASS with notes (§3)    |

## 3. Test runs

- Unit: 12 files, 65 tests passed.
- Integration (Postgres): 4 files, 18 tests passed.
- e2e, all six browser projects, 3 workers: 468 passed, 5 failed, 319 skipped (skips are tests limited to
  one browser project), 27.9 minutes. Reruns of the 5 failures:
  - "services: each listed service jumps to its catalogue entry" (mobile, tablet): passed on rerun. Load timing.
  - "direct visits and refreshes land on the section" (Firefox, Safari): passes alone in 21.7 s / 26.3 s
    against a 30 s limit. Times out when other tests run beside it. Test timing, not a site fault. FIXED: marked `test.slow()` (90 s); passes in all six browsers with 3 workers.
  - "a double tap on the menu button leaves the menu open" (iPhone): the test reports it could not deliver
    two taps within 450 ms on this machine. Environmental, same as earlier runs. NOT TESTED on this machine.

## 4. Launch checklist

- [ ] Domain bought and `APP_ORIGIN` set
- [ ] Resend account, sending domain verified, Resend mailer written and tested
- [ ] Clerk production instance with MFA and restricted sign-up
- [ ] Privacy text reviewed, retention period decided, "To confirm" items answered, page made indexable and added to the sitemap
- [ ] Worker host chosen and the worker running
- [ ] Monitoring provider connected to `/api/health` and errors
- [ ] Contact address confirmed
- [ ] Vercel production env vars set (`APP_ENV=production`), Neon migrations applied
- [ ] Post-deploy checks in [deployment.md](deployment.md) §4 all pass
- [ ] Optional before launch: mobile LCP/TBT work
