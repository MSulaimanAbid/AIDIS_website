/**
 * @file Lab performance check for the main pages (run with `npm run perf`).
 *
 * What it does: opens each page several times in a throttled mobile Chromium,
 * measures LCP, CLS, one interaction (a lab stand-in for INP), TTFB and
 * transfer sizes, prints a Markdown table of medians and fails if a target is missed.
 *
 * Why it exists: gives a repeatable baseline to catch performance regressions
 * before release.
 *
 * Lab performance baseline (roadmap §10.3 targets: LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1).
 *   npm run build && npm start      (in one terminal)
 *   npm run perf                    (BASE_URL defaults to http://localhost:3000)
 * Chromium, mobile viewport, simulated slow 4G (150 ms RTT, 1.6 Mbps) and 4× CPU slowdown —
 * harsher than a typical mid-range phone. Lab numbers are a proxy; field data decides.
 * Exits non-zero if any page misses a target.
 */
import { chromium, devices, type Page } from "@playwright/test";

// Site to test and how many runs per page (the median is reported).
const BASE_URL = process.env.BASE_URL ?? "http://localhost:3000";
const RUNS = Number(process.env.PERF_RUNS ?? 3);

/** One representative interaction per page with a demo or form (lab proxy for INP). */
type Interaction = ((page: Page) => Promise<void>) | undefined;
/**
 * Makes an interaction that clicks a button.
 *
 * Input: `name`, the button's accessible name (text or pattern).
 * Output: an async function that scrolls the first matching button into view and clicks it.
 *
 * Why: most pages are measured by clicking one button, so this avoids repeating that code.
 */
const click = (name: string | RegExp) => async (page: Page) => {
  const target = page.getByRole("button", { name }).first();
  await target.scrollIntoViewIfNeeded();
  await target.click();
};
// Pages to measure, each with its interaction (undefined = load and scroll only).
const pages: Array<{ path: string; interaction: Interaction }> = [
  // The homepage opening animation is no longer mounted (Dec 2026 redesign), so a first visit is
  // the same page as any other: the `?intro=1` entry is gone.
  { path: "/", interaction: undefined },
  { path: "/services", interaction: undefined },
  { path: "/services/automation", interaction: click("Show unmatched orders") },
  { path: "/work", interaction: undefined },
  {
    path: "/work/retail-analytics",
    interaction: async (page) => {
      await page.getByLabel("City").selectOption({ index: 1 });
    },
  },
  { path: "/work/bookflow", interaction: click(/^Submit order/) },
  {
    path: "/work/scenthunt",
    interaction: async (page) => {
      await page.getByText("Celebration").click();
    },
  },
  { path: "/about", interaction: undefined },
  { path: "/contact", interaction: click("Send project brief") },
];

// Targets: LCP and INP in milliseconds, CLS unitless.
const LIMITS = { lcp: 2500, cls: 0.1, inp: 200 };

/**
 * Measures one page load in an already throttled browser page.
 *
 * Input: `page`, a Playwright page; `path`, the URL path to open;
 * `interaction`, the optional action to time.
 * Output: `{ lcp, inp, ttfb, jsKB, totalKB, cls }` for this single run.
 *
 * Why: collects the Core Web Vitals and byte sizes for one run, so main() can
 * take the median over several runs.
 */
async function measure(page: Page, path: string, interaction: Interaction) {
  // Runs in the browser before any page script: record LCP, CLS and the slowest event on window.
  await page.addInitScript(() => {
    const w = window as unknown as { __lcp: number; __cls: number; __inp: number };
    w.__lcp = 0;
    w.__cls = 0;
    w.__inp = 0;
    // LCP: the latest candidate wins.
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) w.__lcp = e.startTime;
    }).observe({ type: "largest-contentful-paint", buffered: true });
    // CLS: add up layout shifts that did not follow user input.
    new PerformanceObserver((l) => {
      for (const e of l.getEntries() as unknown as Array<{
        value: number;
        hadRecentInput: boolean;
      }>)
        if (!e.hadRecentInput) w.__cls += e.value;
    }).observe({ type: "layout-shift", buffered: true });
    // INP stand-in: the longest event (16 ms or more).
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) w.__inp = Math.max(w.__inp, e.duration);
    }).observe({ type: "event", buffered: true, durationThreshold: 16 } as PerformanceObserverInit);
  });

  await page.goto(BASE_URL + path, { waitUntil: "networkidle" });
  // Let LCP settle, then scroll to surface below-the-fold layout shifts.
  await page.waitForTimeout(500);
  await page.mouse.wheel(0, 2000);
  await page.waitForTimeout(500);
  // CLS from load + scroll. Shifts right after real user input don't count toward CLS, but
  // Playwright's synthetic select/change events aren't flagged as input, so read CLS first.
  const loadCls = await page.evaluate(() => (window as unknown as { __cls: number }).__cls);
  if (interaction) {
    await interaction(page);
    await page.waitForTimeout(800);
  }
  const metrics = await page.evaluate(() => {
    const w = window as unknown as { __lcp: number; __cls: number; __inp: number };
    const resources = performance.getEntriesByType("resource") as PerformanceResourceTiming[];
    const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming;
    // No named helper functions in here: tsx adds a `__name` wrapper the browser doesn't have.
    // Add up transfer bytes for all resources and for scripts alone.
    let js = 0;
    let all = 0;
    for (const r of resources) {
      // Fall back to the body size when transferSize is 0 (e.g. cached).
      const bytes = r.transferSize || r.encodedBodySize || 0;
      all += bytes;
      if (r.initiatorType === "script" || r.name.endsWith(".js")) js += bytes;
    }
    return {
      lcp: w.__lcp,
      inp: w.__inp,
      ttfb: nav.responseStart,
      jsKB: js / 1024,
      totalKB: (all + (nav.transferSize || nav.encodedBodySize || 0)) / 1024,
    };
  });
  return { ...metrics, cls: loadCls };
}

/**
 * Returns the median of a list of numbers.
 *
 * Input: `xs`, the values from each run.
 * Output: the middle value after sorting (the upper middle for even lengths).
 *
 * Why: the median smooths out one unusually fast or slow run.
 */
const median = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];

/**
 * Runs every page RUNS times and prints the results table.
 *
 * Input: none (reads BASE_URL and PERF_RUNS from the environment).
 * Output: a promise; prints a Markdown table and sets exit code 1 if any page misses a target.
 *
 * Why: the entry point of the script.
 */
async function main() {
  const browser = await chromium.launch();
  const rows: string[] = [];
  let failed = false;
  for (const { path, interaction } of pages) {
    const results = [];
    for (let i = 0; i < RUNS; i++) {
      // A fresh context per run so caches from the previous run do not help.
      const context = await browser.newContext({ ...devices["Pixel 7"] });
      const page = await context.newPage();
      const cdp = await context.newCDPSession(page);
      // Simulated slow 4G: 150 ms latency, 1.6 Mbps down, 750 Kbps up.
      await cdp.send("Network.enable");
      await cdp.send("Network.emulateNetworkConditions", {
        offline: false,
        latency: 150,
        downloadThroughput: (1.6 * 1024 * 1024) / 8,
        uploadThroughput: (750 * 1024) / 8,
      });
      await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
      results.push(await measure(page, path, interaction));
      await context.close();
    }
    const m = {
      lcp: median(results.map((r) => r.lcp)),
      cls: median(results.map((r) => r.cls)),
      inp: median(results.map((r) => r.inp)),
      ttfb: median(results.map((r) => r.ttfb)),
      jsKB: median(results.map((r) => r.jsKB)),
      totalKB: median(results.map((r) => r.totalKB)),
    };
    // A page passes only if all three targets are met.
    const ok = m.lcp <= LIMITS.lcp && m.cls <= LIMITS.cls && m.inp <= LIMITS.inp;
    failed ||= !ok;
    rows.push(
      `| ${path} | ${Math.round(m.lcp)} ms | ${m.cls.toFixed(3)} | ${interaction ? `${Math.round(m.inp)} ms` : "—"} | ${Math.round(m.ttfb)} ms | ${Math.round(m.jsKB)} KB | ${Math.round(m.totalKB)} KB | ${ok ? "pass" : "FAIL"} |`,
    );
  }
  await browser.close();
  console.log(`Median of ${RUNS} runs · Pixel 7 viewport · slow 4G · 4× CPU slowdown\n`);
  console.log(
    "| Page | LCP | CLS | Interaction | TTFB | JS (transfer) | Total (transfer) | Targets |",
  );
  console.log("| --- | --- | --- | --- | --- | --- | --- | --- |");
  for (const r of rows) console.log(r);
  if (failed) process.exitCode = 1;
}

// Any crash (e.g. server not running) prints the error and exits with failure.
main().catch((error) => {
  console.error(error);
  process.exit(1);
});
