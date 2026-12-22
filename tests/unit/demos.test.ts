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

describe("BookFlow", () => {
  const [complete, missingCover] = sampleBookOrders;

  it("queues a complete order and blocks the same order submitted twice", () => {
    let s = submitOrder(emptyIntake, complete);
    s = submitOrder(s, complete);
    expect(s.entries).toHaveLength(1);
    expect(s.entries[0].state).toBe("queued-for-printing");
    expect(s.log.map((l) => l.kind)).toEqual(["accepted", "duplicate-blocked"]);
  });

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

describe("Retail analytics", () => {
  it("has 72 orders with unique IDs", () => {
    expect(sampleRetailOrders).toHaveLength(72);
    expect(new Set(sampleRetailOrders.map((o) => o.id)).size).toBe(72);
  });

  it("splits every selection into delivered and returned without loss", () => {
    const all = summarize(sampleRetailOrders);
    expect(all.deliveredCount + all.returnedCount).toBe(72);
    expect(all.returnedCount).toBeGreaterThan(0);
    const total = sampleRetailOrders.reduce((s, o) => s + o.amount, 0);
    expect(all.deliveredSales + all.returnedValue).toBe(total);
  });

  it("filters by city and channel", () => {
    const sel = filterOrders(sampleRetailOrders, { city: "Lahore", channel: "WhatsApp" });
    expect(sel).toHaveLength(6);
    expect(sel.every((o) => o.city === "Lahore" && o.channel === "WhatsApp")).toBe(true);
    expect(filterOrders(sampleRetailOrders, { city: "all", channel: "Website" })).toHaveLength(24);
    expect(summarizeByCity(sel).map((r) => r.city)).toEqual(["Lahore"]);
  });

  it("returns a zero rate for an empty selection", () => {
    expect(summarize([]).returnRate).toBe(0);
  });

  it("exports CSV with a header, one row per order and safe quoting", () => {
    const csv = toCsv(sampleRetailOrders.slice(0, 2));
    const lines = csv.trimEnd().split("\r\n");
    expect(lines[0]).toBe("order_id,city,channel,amount_pkr,status,data_note");
    expect(lines).toHaveLength(3);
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

describe("ScentHunt", () => {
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

  it("returns no top match when nothing in budget scores", () => {
    const ranked = rankBlends(sampleBlends, {
      family: "Amber",
      occasion: "Celebration",
      maxPrice: 3000,
    });
    expect(topMatch(ranked)).toBeNull();
  });

  it("breaks ties by lower price", () => {
    const ranked = rankBlends(sampleBlends, {
      family: "Citrus",
      occasion: "Everyday",
      maxPrice: 8000,
    });
    expect(ranked.slice(0, 2).map((r) => r.blend.name)).toEqual(["Lime Breeze", "Bergamot Day"]);
  });
});
