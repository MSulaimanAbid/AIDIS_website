/*
 * Lab performance baseline (roadmap §10.3 targets: LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1).
 *   npm run build && npm start      (in one terminal)
 *   npm run perf                    (BASE_URL defaults to http://localhost:3000)
 * Chromium, mobile viewport, simulated slow 4G (150 ms RTT, 1.6 Mbps) and 4× CPU slowdown —
 * harsher than a typical mid-range phone. Lab numbers are a proxy; field data decides.
 * Exits non-zero if any page misses a target.
 */
import { chromium, devices, type Page } from "@playwright/test";

const BASE_URL = process.env.BASE_URL ?? "http://localhost:3000";
const RUNS = Number(process.env.PERF_RUNS ?? 3);

/** One representative interaction per page with a demo or form (lab proxy for INP). */
type Interaction = ((page: Page) => Promise<void>) | undefined;
const click = (name: string | RegExp) => async (page: Page) => {
  const target = page.getByRole("button", { name }).first();
  await target.scrollIntoViewIfNeeded();
  await target.click();
};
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

const LIMITS = { lcp: 2500, cls: 0.1, inp: 200 };

async function measure(page: Page, path: string, interaction: Interaction) {
  await page.addInitScript(() => {
    const w = window as unknown as { __lcp: number; __cls: number; __inp: number };
    w.__lcp = 0;
    w.__cls = 0;
    w.__inp = 0;
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) w.__lcp = e.startTime;
    }).observe({ type: "largest-contentful-paint", buffered: true });
    new PerformanceObserver((l) => {
      for (const e of l.getEntries() as unknown as Array<{
        value: number;
        hadRecentInput: boolean;
      }>)
        if (!e.hadRecentInput) w.__cls += e.value;
    }).observe({ type: "layout-shift", buffered: true });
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
    let js = 0;
    let all = 0;
    for (const r of resources) {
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

const median = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];

async function main() {
  const browser = await chromium.launch();
  const rows: string[] = [];
  let failed = false;
  for (const { path, interaction } of pages) {
    const results = [];
    for (let i = 0; i < RUNS; i++) {
      const context = await browser.newContext({ ...devices["Pixel 7"] });
      const page = await context.newPage();
      const cdp = await context.newCDPSession(page);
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

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
