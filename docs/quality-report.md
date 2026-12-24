# AIDIS website — quality report (Phase 5)

Security checklist, accessibility report and performance baseline required by the implementation
roadmap (§10, §11.1). Measured on 20 December 2026 against a local production build.

## Automated test coverage

| Suite                    | Command                                     | Result                            |
| ------------------------ | ------------------------------------------- | --------------------------------- |
| Lint, types, formatting  | `npm run lint`, `typecheck`, `format:check` | Pass                              |
| Unit                     | `npm test`                                  | 34 passed                         |
| Integration (PostgreSQL) | `npm run test:integration`                  | 18 passed                         |
| Browser + accessibility  | `npm run test:e2e`                          | 207 passed, 135 skipped by design |

Browser projects: Chromium at 1440 px (desktop), 768 px (tablet) and 390 px (Android phone profile);
Firefox and WebKit (Safari engine) at 1440 px; WebKit iPhone 15 profile. Behaviour-only tests (API,
inbox, resilience, keyboard path) run once on desktop Chromium; layout, axe and demo tests run on every
project — that is what the skips are.

Known test-environment limits: Playwright's WebKit is the Safari engine on Windows, not Safari on macOS
or iOS — a real iPhone and Mac check is still recommended. WebKit cannot enable "full keyboard access",
so the skip-link test there starts from a focused link instead of pressing Tab.

## Security checklist

| Requirement (roadmap §10.1)                               | Status                        | How                                                                                                                                                                                                                                                                                        |
| --------------------------------------------------------- | ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Managed staff sign-in with MFA                            | Done (Clerk)                  | Invitation-only sign-up, authenticator app + backup codes required (Clerk dev instance configured; repeat on the production instance). The app also refuses sessions without a verified second factor and re-checks the staff record per request. Dev sign-in refused outside development. |
| Secure HTTP-only session cookie                           | Done                          | HMAC-signed, `HttpOnly`, `SameSite=Lax`, `Secure` on https, scoped to `/admin`, 8-hour expiry                                                                                                                                                                                              |
| Active membership + role checked on every private request | Done                          | Staff row re-read on every page and action; deactivation takes effect immediately                                                                                                                                                                                                          |
| Private responses not cached                              | Done                          | `Cache-Control: no-store` on `/admin/*` and `/api/*` (tested)                                                                                                                                                                                                                              |
| Origin validation / CSRF protection for staff mutations   | Done                          | Next.js server-action origin check + explicit `Origin` = host check + `SameSite` cookie                                                                                                                                                                                                    |
| 401 for missing session, 403 for insufficient role        | Done                          | Pages redirect to sign-in; actions refuse with an error (owner-only actions hidden and refused for members)                                                                                                                                                                                |
| Public body limit 16 KB                                   | Done                          | Streaming cap → 413 (tested)                                                                                                                                                                                                                                                               |
| 5 submissions / 10 min / address, shared limiter          | Done                          | PostgreSQL fixed window; retries of a stored inquiry don't count (tested)                                                                                                                                                                                                                  |
| Hidden spam trap                                          | Done                          | `website` honeypot; bots get a fake reference, nothing stored (tested)                                                                                                                                                                                                                     |
| Secrets server-side only                                  | Done                          | Read only through `lib/server/env.ts`; `server-only` imports fail the build if used in client code; no `NEXT_PUBLIC_` variables                                                                                                                                                            |
| Request bodies redacted from logs                         | Done                          | Logs carry event name, error class/code and ids only — never bodies, names, emails or database error messages (audited)                                                                                                                                                                    |
| Inquiry text rendered as plain text                       | Done                          | React text nodes only; no HTML rendering of visitor input                                                                                                                                                                                                                                  |
| No raw internal errors exposed                            | Done                          | API returns generic error codes; error pages show only a reference digest (database-outage test checks the body)                                                                                                                                                                           |
| Deletion schedule applied to notes and queued tasks       | Partly — **pending decision** | Owner deletion removes inquiry, notes, activity and queued notification together (tested). The automatic retention schedule awaits approval.                                                                                                                                               |
| Security headers                                          | Done                          | CSP, `nosniff`, `Referrer-Policy`, `X-Frame-Options: DENY`, `frame-ancestors 'none'`, COOP, `Permissions-Policy`, HSTS on production https                                                                                                                                                 |

**Content-Security-Policy trade-off.** Nonce-based CSP requires every page to render dynamically, which
Next.js does not support together with Partial Prerendering. The policy therefore allows inline scripts
(`script-src 'self' 'unsafe-inline'`) but blocks all third-party scripts, plugins (`object-src 'none'`),
framing, `<base>` changes and cross-origin form posts. Revisit if third-party scripts are ever added.

**Proxy requirement.** The rate limiter keys on the left-most `X-Forwarded-For` entry. Production must
run behind a proxy or CDN that overwrites this header; otherwise a client could choose its own bucket.

**Abuse cases covered by tests:** double click, duplicate retry, same key with different content,
concurrent identical requests, database outage (503, no false success), network failure during send
(draft kept, same idempotency key on retry), mail outage (retry schedule → exhausted → owner retry),
unauthenticated access, member vs owner controls, stale edit from a second tab, crashed worker (lease
expiry), honeypot, rate limit, oversized and non-JSON bodies.

## Accessibility report

Target: WCAG 2.2 AA (roadmap §10.3).

| Check                                  | Method                                                                                             | Result           |
| -------------------------------------- | -------------------------------------------------------------------------------------------------- | ---------------- |
| Automated WCAG A/AA rules              | axe-core on every public route, 404, staff sign-in, inbox and inquiry detail                       | No violations    |
| One H1, landmarks, skip link           | Browser tests on every route                                                                       | Pass             |
| Keyboard-only use                      | Contact form completed and sent with the keyboard; skip link; menu dialog Escape and focus return  | Pass             |
| Visible focus                          | Every one of the first 25 tab stops on the homepage has a ≥ 2 px focus ring                        | Pass             |
| Screen-reader announcements            | Live regions on demos and form status; error summary receives focus; error pages focus the heading | Pass (automated) |
| 200% zoom                              | All public routes at 720 CSS px: no sideways scrolling                                             | Pass             |
| 320 px reflow                          | Busiest pages at 320 px: no sideways scrolling                                                     | Pass             |
| Text spacing (WCAG 1.4.12)             | Overrides for line-height, letter/word spacing, paragraph spacing; no overflow or clipped controls | Pass             |
| Touch targets                          | Buttons, fields and button-links ≥ 44 px tall on phone layouts                                     | Pass             |
| Windows high-contrast (forced colours) | Visual review of home and contact; filled buttons now keep a visible edge                          | Pass (fixed)     |
| Reduced motion                         | Animations neutralised under `prefers-reduced-motion`                                              | Pass             |
| Colour not used alone                  | Status labels carry an icon and text; charts have legend, values and a table view                  | Pass (review)    |

**Still needs a person** (cannot be automated): a walkthrough with NVDA (Windows) and VoiceOver
(iPhone and Mac), and a check in Windows high-contrast mode on a real machine. Recommended before launch; the automated checks above
cover the markup those tools rely on.

## Performance baseline

Roadmap targets (mobile, 75th percentile of real visits): LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1.

Lab measurement with `npm run perf`: Chromium, Pixel 7 viewport, simulated slow 4G (150 ms RTT,
1.6 Mbps) and 4× CPU slowdown — harsher than a typical mid-range phone. Median of 3 runs, local server.

| Page                   | LCP     | CLS   | Interaction | JS (transfer) | Total (transfer) | Targets |
| ---------------------- | ------- | ----- | ----------- | ------------- | ---------------- | ------- |
| /                      | 1632 ms | 0.000 | 72 ms       | 194 KB        | 276 KB           | Pass    |
| /services              | 1532 ms | 0.000 | —           | 156 KB        | 236 KB           | Pass    |
| /services/automation   | 1196 ms | 0.000 | 64 ms       | 194 KB        | 275 KB           | Pass    |
| /work                  | 1524 ms | 0.000 | —           | 158 KB        | 244 KB           | Pass    |
| /work/retail-analytics | 1172 ms | 0.000 | n/a¹        | 162 KB        | 248 KB           | Pass    |
| /work/bookflow         | 1136 ms | 0.000 | 96 ms       | 200 KB        | 287 KB           | Pass    |
| /work/scenthunt        | 1096 ms | 0.000 | 88 ms       | 200 KB        | 282 KB           | Pass    |
| /about                 | 1508 ms | 0.000 | —           | 152 KB        | 234 KB           | Pass    |
| /contact               | 1552 ms | 0.000 | 144 ms      | 194 KB        | 286 KB           | Pass    |

¹ A scripted dropdown change is not recorded by the browser's Event Timing API, so no value is reported.

Notes: pages are prerendered (server response ~150 ms under the simulated network); the only image is the
logo (fixed dimensions); the font is self-hosted. Lab numbers are a proxy — confirm with field data
(real-user LCP/INP/CLS) once hosting and analytics are chosen.

## Redesign check (one-screen redesign, 21 December 2026)

Re-run after the one-screen redesign and page transitions, against a local production build.

| Check                                       | Result                                                                                                          |
| ------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| Lint, types, formatting                     | Pass                                                                                                            |
| Unit / integration                          | 41 passed / 18 passed                                                                                           |
| Browser + accessibility (six projects)      | 220 passed, 175 skipped by design; 1 Firefox timeout under full parallel load, passed 3 of 3 on re-run          |
| Layout audit (16 routes × 6 viewport sizes) | No horizontal overflow, no broken in-page anchors, all 37 link targets valid                                    |
| First screen fills the viewport             | 1440×900, 1280×800, 1024×768 on every page; Contact is 8–14px taller at 1280/1024, with every control on screen |
| Page transitions                            | Nav clicks finish within 450ms; back/forward restore the page; reduced motion sets every duration to 0          |
| Performance (5 runs, same lab settings)     | LCP 1484–1960ms, CLS 0, interaction ≤ 192ms (Contact, close to the 200ms target)                                |

Remaining audit notes, accepted: ScentHunt's radio inputs are visually hidden (their labels are the
44px targets); Clerk's "Clerk logo" link (48×14) is third-party; Clerk's own sign-in heading is hidden
so the page shows one H1; the dev-key warning disappears on the production Clerk instance.

## Final check (premium dark redesign, 21 December 2026)

Re-run after the Clotra-reference redesign (dark design system, centred heroes, transparent header
with the sliding nav pill, one shared page background, linked services on the Services hero, About
heading "AIDIS"), against a local production build.

| Check                                       | Result                                                                                                                         |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Lint, types, formatting                     | Pass                                                                                                                           |
| Unit                                        | 41 passed                                                                                                                      |
| Browser + accessibility (six projects)      | 233 passed, 175 skipped by design; in later full runs single Firefox timeouts under full parallel load, each passing on re-run |
| Click-through                               | Every visible link and button on 15 public pages: 275 clicks at 1440×900, 234 at 390×844; mobile menu links, back and forward  |
| Layout audit (16 routes × 6 viewport sizes) | No horizontal overflow, no broken in-page anchors, no fake links                                                               |
| First screen fills the viewport             | Every page at 1440×900, 1280×800, 1024×768 except Contact at 1024×768 (28px taller, every control on screen)                   |
| Performance (Pixel 7, 4× CPU, slow 4G)      | LCP 1396–1768ms on Home, Services, Automation, Work, About, Contact; CLS 0; ~200KB JavaScript per page                         |

Notes: in Firefox under full six-project load, the contact form occasionally hydrates too late for
the test's wait; 30 direct Firefox loads of /contact were all ready (median 0.8s, max 3.6s). The
opening animation now allows late script start (shortened count, 6s failsafe) so it no longer
skips on a slow dev server.

## Premium motion and mobile refinement check (22 December 2026)

Final QA after two briefs: the desktop premium UI/animation and parallax briefs, and the mobile
optimization brief (11 stages). Measured against a local production build.

What changed, in short: a shared card hover; magnetic hero and header buttons; a spotlight that
follows the pointer on cards; section headings that lift out of a mask; scroll and mouse parallax on
decorative layers only; a retimed first screen; chart bars that grow in; a sending spinner and a
success tick on the contact form; a frosted desktop header once scrolled; the new supporting tagline
"Smart Decisions. Smart Solutions."; and the phone work (hero, menu, header that hides on scroll,
About extras, spacing and type).

| Check                                  | Result                                                                                                                                |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Lint, types, formatting                | Pass (`.vscode/extensions.json` is flagged by Prettier: an editor file outside this work, left alone)                                 |
| Unit / integration                     | 41 passed / 18 passed                                                                                                                 |
| Browser + accessibility (six projects) | 252 passed, 192 skipped by design, 0 failed                                                                                           |
| Desktop unchanged by the mobile work   | 45 of 45 page/size combinations (1280, 1440, 1920) identical to the desktop baseline in layout and pixels                             |
| Viewport sweep, motion on (Chromium)   | 14 pages × 16 sizes: phones 320–430px, phones in landscape, tablets 768/820, touch tablets 1024/1180, desktop 1280/1440/1920          |
| Viewport sweep, motion on (WebKit)     | 6 pages × iPhone SE, iPhone 15 (portrait and landscape) and iPad sizes                                                                |
| Sweep findings                         | No sideways scrolling during or after animations; every section revealed after scrolling; no stuck hover or button pull after a touch |
| Browser consoles                       | Clean in Chromium, Firefox and WebKit on every page                                                                                   |
| Layout shift                           | 0 on every page, while loading and while scrolling                                                                                    |
| Reduced motion                         | Parallax, pointer effects and reveals off; content never hidden                                                                       |
| Keyboard / forced colours              | Every focus stop has a visible indicator; glows hidden in forced-colours mode                                                         |

Fixed during this round's QA:

- **Idle phone work.** The homepage hero's endless decoration kept the browser redrawing about 60
  times a second even when scrolled far below it. It now pauses off screen: 0 redraws while idle.
- **Slow section reveals on phones.** Sections already on screen waited for the app's scripts before
  appearing (over 4s on a slowed phone). On phones and tablets they now start as the page arrives.
- **Sideways overflow on /work (phones).** Project text slid in from the side and widened the page
  by up to 17px. Below 1024px, where text and picture are stacked, it now rises instead.
- **Firefox console error on /contact.** Zod's eval check was reported as a CSP violation. Zod's
  eval-based validators are now switched off (`lib/zod.ts`), enforced by a lint rule.
- **Performance script.** `npm run perf` clicked a homepage demo that is no longer on the homepage.

### Performance (`npm run perf`, Pixel 7, slow 4G, 4× CPU, median of 3)

| Page                   | LCP     | CLS   | Interaction | Targets     |
| ---------------------- | ------- | ----- | ----------- | ----------- |
| /                      | 1332 ms | 0.000 | —           | Pass        |
| / (opening animation)  | 1524 ms | 0.000 | —           | Pass        |
| /services              | 1372 ms | 0.000 | —           | Pass        |
| /services/automation   | 1612 ms | 0.000 | 88 ms       | Pass        |
| /work                  | 1536 ms | 0.000 | —           | Pass        |
| /work/retail-analytics | 1768 ms | 0.000 | 0 ms¹       | Pass        |
| /work/bookflow         | 1704 ms | 0.000 | 128 ms      | Pass        |
| /work/scenthunt        | 1628 ms | 0.000 | 112 ms      | Pass        |
| /about                 | 1376 ms | 0.000 | —           | Pass        |
| /contact               | 1592 ms | 0.000 | 216 ms      | Borderline² |

¹ A scripted dropdown change is not recorded by the browser's Event Timing API.

² Submitting the empty contact form (which shows the error summary) took 216ms in this run (target 200ms). In
direct tests without the network simulation it ranged 128–216ms (median 160ms). The handler and
React's update take about 40ms; the rest is the browser drawing the frame. This test browser draws
in software (no GPU); with the laptop's GPU it was 112–224ms (median about 132ms). The full-page
background accounts for about 16ms; it dates from the earlier redesign, when this measured up to
192ms. Not a regression from this round. Confirm with real-visitor data after launch.

LCP note: browsers record the largest text or image when it first appears. Reveals start from 1%
opacity (invisible) rather than 0, because Chrome does not count content that fades in from fully
transparent and would otherwise report it seconds late.

Test-environment limits (unchanged): Playwright's WebKit is the Safari engine on Windows, not Safari
on an iPhone or Mac; headless browsers here draw in software, so frame rates from them are not
meaningful. A check on a real iPhone and Android phone is still recommended before launch.

## Retro multi-page redesign check (24 December 2026)

Whole public frontend restyled to the first concept video (deep purple and near-black bands, cream
retro windows, pixel labels and buttons); the opening animation follows the second video. Corrected
the same day to a multi-page site: the homepage only previews, each page carries its full content.

| Check                                  | Result                                                                   |
| -------------------------------------- | ------------------------------------------------------------------------ |
| Lint, types, formatting                | Pass                                                                     |
| Unit                                   | 44 passed                                                                |
| Browser + accessibility (six projects) | 319 passed, 239 skipped by design, 0 failed                              |
| Viewport sweep (16 routes × 10 widths) | 320–1920 px: no horizontal overflow, no broken images, no console errors |
| axe WCAG A/AA (12 routes, dev server)  | No violations                                                            |

Fixed during the check: the `--color-pixel` token made every `text-pixel` label #6b35a8 (Tailwind
reads `text-pixel` as a colour too), failing contrast on the nav, buttons and section tags; renamed
to `--color-rule` (`border-rule`). Also fixed phone overflow in the Services catalogue and the
analytics excerpt table, and a cropped project preview on phones.

The opening animation (homepage only, once per tab, never with reduced motion) is covered by
tests/e2e/intro.spec.ts, including a check that the logo lands within 1 px of the header logo.

## UI/UX refinement check (24 December 2026)

Changes: decorative section numbers removed from the homepage; the "From first call to launch"
timeline now replays every time it scrolls back into view (Intersection Observer, reset only once
fully out of view, instant with reduced motion); featured project cards animate their bars and
rows on hover, keyboard focus and, on touch screens, when scrolled into view; About lost "What
the studio builds" and its duplicate process timeline, and its five capability cards now sit in
one horizontal scroll-snap row; the Services hero is separate from a listing styled like the Work
page's project windows; Contact left the main navigation (the page, form and backend are
unchanged and reached through "Start a project"); section spacing went from 64/80/96px to
72/96/112px, and same-colour neighbours keep half a gap instead of none; colour tokens match the
brand values (#08060D, #16002F, #F5EEDC); the browser-tab icon is now the traced AIDIS mark only
(`app/icon.svg`, `favicon.ico`, 16/32/48px PNGs), lavender with a deep-purple rim so it reads on
light and dark tabs. The previous full-logo icons are kept in `docs/brand/`.

Follow-ups the same day: the About row has a working retro scrollbar (drag the thumb, click the
track, ◂ ▸ end buttons; the native bar returns without JavaScript); the Services catalogue
alternates image and text (image right on the 1st, 3rd and 5th, left on the 2nd and 4th; image
first on phones), with each preview's pixel shadow on its outer side and the featured-card hover
motion; the Work library shows one project window at a time.

Checked: tsc, eslint, vitest, production build, the Playwright suite in six browser setups, and a
sweep of 15 routes at 320×640, 360×740, 375×812, 390×844, 414×896, 430×932, 768×1024,
1280×800, 1440×900 and 1920×1080 (no horizontal overflow, broken images or console errors; axe
clean at 390 and 1440px).

## Open items that need a decision

1. ~~Identity provider with MFA~~ — Clerk (done). Production instance still to be created on the
   final domain, with the same restricted sign-up and MFA settings.
2. ~~Email provider~~ — Resend chosen; paused until the production domain exists (notifications
   currently log only).
3. ~~Analytics provider~~ — PostHog (US cloud, cookieless), wired: page views, `service_view`,
   `demo_open`, `contact_start`, `inquiry_created`; properties are only service/demo slugs; URLs keep
   only `utm_*`; no autocapture, recordings or storage. Verified 2026-12-21: page views,
   `service_view`, `demo_open` and `contact_start` arrive in PostHog project 833797 (cookieless mode
   enabled there) with no cookies or browser storage written. `inquiry_created` not yet observed live.
4. ~~Hosting~~ — Vercel chosen (plan still to pick); database on Neon. Still open: the inquiry
   retention period and the final privacy page (currently a non-indexed draft).
5. Production domain for `APP_ORIGIN` (canonical URLs, sitemap and share images).
6. A check on a real iPhone and Android phone (motion, menu, header, contact form), and NVDA /
   VoiceOver walkthroughs.
7. Contact form interaction time: borderline in the lab (see the 22 December check); confirm with
   real-visitor data after launch.
8. Wording marked as draft for approval, and whether Contact, Privacy and the detail pages get label
   badges like the other page headers.
