/**
 * @file Unit tests for the logic behind the three interactive project demos.
 *
 * What it does: checks BookFlow (order intake), Retail analytics (filters,
 * totals, CSV export) and ScentHunt (blend ranking) in lib/demos.
 *
 * Why it exists: the demos run in the visitor's browser on sample data, and
 * their results must stay correct and consistent with what the pages claim.
 */
import { describe, expect, it } from "vitest";
import { addCover, emptyIntake, sampleBookOrders, submitOrder } from "@/lib/demos/bookflow";
import {
  filterOrders,
  sampleRetailOrders,
  summarize,
  summarizeByCity,
  toCsv,
  type RetailOrder,
} from "@/lib/demos/retail";
import { rankBlends, sampleBlends, topMatch } from "@/lib/demos/scenthunt";

// Checks the book-printing order intake demo (lib/demos/bookflow).
describe("BookFlow", () => {
  // The first two sample orders: one complete, one without a cover.
  const [complete, missingCover] = sampleBookOrders;

  // Proves a complete order is queued and a second identical submit is blocked.
  it("queues a complete order and blocks the same order submitted twice", () => {
    let s = submitOrder(emptyIntake, complete);
    s = submitOrder(s, complete);
    expect(s.entries).toHaveLength(1);
    expect(s.entries[0].state).toBe("queued-for-printing");
    expect(s.log.map((l) => l.kind)).toEqual(["accepted", "duplicate-blocked"]);
  });

  // Proves the missing-cover pause, the duplicate block and the resume after adding a cover.
  it("pauses an order with a missing cover and resumes once the cover is added", () => {
    let s = submitOrder(emptyIntake, missingCover);
    expect(s.entries[0].state).toBe("paused-missing-cover");
    s = submitOrder(s, missingCover);
    expect(s.log.at(-1)?.kind).toBe("duplicate-blocked");
    s = addCover(s, missingCover.ref);
    expect(s.entries[0]).toMatchObject({ state: "queued-for-printing", order: { hasCover: true } });
    expect(addCover(s, missingCover.ref)).toBe(s); // no-op once queued
  });
});

// Checks the retail sales dashboard demo (lib/demos/retail).
describe("Retail analytics", () => {
  // Proves the sample data size and that no order id repeats.
  it("has 72 orders with unique IDs", () => {
    expect(sampleRetailOrders).toHaveLength(72);
    expect(new Set(sampleRetailOrders.map((o) => o.id)).size).toBe(72);
  });

  // Proves delivered + returned covers every order and every rupee, with nothing lost.
  it("splits every selection into delivered and returned without loss", () => {
    const all = summarize(sampleRetailOrders);
    expect(all.deliveredCount + all.returnedCount).toBe(72);
    expect(all.returnedCount).toBeGreaterThan(0);
    const total = sampleRetailOrders.reduce((s, o) => s + o.amount, 0);
    expect(all.deliveredSales + all.returnedValue).toBe(total);
  });

  // Proves the city and channel filters, including "all", and the per-city summary.
  it("filters by city and channel", () => {
    const sel = filterOrders(sampleRetailOrders, { city: "Lahore", channel: "WhatsApp" });
    expect(sel).toHaveLength(6);
    expect(sel.every((o) => o.city === "Lahore" && o.channel === "WhatsApp")).toBe(true);
    expect(filterOrders(sampleRetailOrders, { city: "all", channel: "Website" })).toHaveLength(24);
    expect(summarizeByCity(sel).map((r) => r.city)).toEqual(["Lahore"]);
  });

  // Proves an empty selection gives 0 instead of dividing by zero.
  it("returns a zero rate for an empty selection", () => {
    expect(summarize([]).returnRate).toBe(0);
  });

  // Proves the CSV layout and that formula-like cells are escaped (CSV injection guard).
  it("exports CSV with a header, one row per order and safe quoting", () => {
    const csv = toCsv(sampleRetailOrders.slice(0, 2));
    const lines = csv.trimEnd().split("\r\n");
    expect(lines[0]).toBe("order_id,city,channel,amount_pkr,status,data_note");
    expect(lines).toHaveLength(3);
    // An id that a spreadsheet would run as a formula; it must be quoted and prefixed with an apostrophe.
    const tricky: RetailOrder = {
      id: '=HYPERLINK("x")',
      city: "Lahore",
      channel: "Website",
      amount: 1,
      status: "Delivered",
    };
    expect(toCsv([tricky]).split("\r\n")[1].startsWith(`"'=HYPERLINK(""x"")"`)).toBe(true);
  });
});

// Checks the fragrance recommendation demo (lib/demos/scenthunt).
describe("ScentHunt", () => {
  // Proves every blend is ranked and the top match comes with its reasons.
  it("ranks all eight blends and explains the top match", () => {
    const ranked = rankBlends(sampleBlends, {
      family: "Woody",
      occasion: "Office",
      maxPrice: 5000,
    });
    expect(ranked).toHaveLength(8);
    const top = topMatch(ranked)!;
    expect(top.blend.name).toBe("Cedar Study");
    expect(top.score).toBe(5);
    expect(top.reasons[0]).toMatch(/woody/);
  });

  // Proves an over-budget blend is never the top match and sorts after all in-budget ones.
  it("never picks a blend above the price limit", () => {
    const ranked = rankBlends(sampleBlends, {
      family: "Woody",
      occasion: "Evening",
      maxPrice: 5000,
    });
    const top = topMatch(ranked)!;
    expect(top.withinBudget).toBe(true);
    expect(top.blend.name).not.toBe("Oud Nights");
    const overBudget = ranked.findIndex((r) => !r.withinBudget);
    expect(ranked.slice(overBudget).every((r) => !r.withinBudget)).toBe(true);
  });

  // Proves null is returned when no in-budget blend scores at all.
  it("returns no top match when nothing in budget scores", () => {
    const ranked = rankBlends(sampleBlends, {
      family: "Amber",
      occasion: "Celebration",
      maxPrice: 3000,
    });
    expect(topMatch(ranked)).toBeNull();
  });

  // Proves equal scores are ordered by the cheaper blend first.
  it("breaks ties by lower price", () => {
    const ranked = rankBlends(sampleBlends, {
      family: "Citrus",
      occasion: "Everyday",
      maxPrice: 8000,
    });
    expect(ranked.slice(0, 2).map((r) => r.blend.name)).toEqual(["Lime Breeze", "Bergamot Day"]);
  });
});
