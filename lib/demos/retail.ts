/*
 * Retail analytics (company profile): 72 fictional orders, filtered by city and channel, comparing
 * delivered sales with returns, exportable as CSV. The dataset is generated deterministically so
 * every visitor and every test sees identical figures.
 */

export const cities = ["Karachi", "Lahore", "Islamabad", "Faisalabad"] as const;
export const channels = ["Website", "Instagram", "WhatsApp"] as const;
export type City = (typeof cities)[number];
export type Channel = (typeof channels)[number];
export type OrderStatus = "Delivered" | "Returned";

export type RetailOrder = {
  id: string;
  city: City;
  channel: Channel;
  amount: number;
  status: OrderStatus;
};

const baseAmounts = [2400, 3150, 1800, 4200, 2750, 3600];

function buildSampleOrders(): RetailOrder[] {
  const orders: RetailOrder[] = [];
  let n = 0;
  cities.forEach((city, ci) => {
    channels.forEach((channel, chi) => {
      baseAmounts.forEach((base, k) => {
        const amount = base + ci * 150 + chi * 100;
        // Deterministic pattern giving a mix of returns that differs by city and channel.
        const returned = (k * 5 + ci * 3 + chi * 2) % 7 === 0;
        orders.push({
          id: `R-${String(1001 + n).padStart(4, "0")}`,
          city,
          channel,
          amount,
          status: returned ? "Returned" : "Delivered",
        });
        n += 1;
      });
    });
  });
  return orders;
}

export const sampleRetailOrders: readonly RetailOrder[] = buildSampleOrders();

export type RetailFilter = { city: City | "all"; channel: Channel | "all" };

export function filterOrders(orders: readonly RetailOrder[], f: RetailFilter): RetailOrder[] {
  return orders.filter(
    (o) =>
      (f.city === "all" || o.city === f.city) && (f.channel === "all" || o.channel === f.channel),
  );
}

export type RetailSummary = {
  orderCount: number;
  deliveredCount: number;
  deliveredSales: number;
  returnedCount: number;
  returnedValue: number;
  /** Returned orders ÷ all orders in the selection; 0 when empty. */
  returnRate: number;
};

export function summarize(orders: readonly RetailOrder[]): RetailSummary {
  const delivered = orders.filter((o) => o.status === "Delivered");
  const returned = orders.filter((o) => o.status === "Returned");
  return {
    orderCount: orders.length,
    deliveredCount: delivered.length,
    deliveredSales: delivered.reduce((s, o) => s + o.amount, 0),
    returnedCount: returned.length,
    returnedValue: returned.reduce((s, o) => s + o.amount, 0),
    returnRate: orders.length ? returned.length / orders.length : 0,
  };
}

export function summarizeByCity(orders: readonly RetailOrder[]) {
  return cities
    .map((city) => ({ city, ...summarize(orders.filter((o) => o.city === city)) }))
    .filter((row) => row.orderCount > 0);
}

/** RFC 4180 field quoting, plus a guard against spreadsheet formula injection. */
function csvField(value: string | number): string {
  let s = String(value);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCsv(orders: readonly RetailOrder[]): string {
  const header = ["order_id", "city", "channel", "amount_pkr", "status", "data_note"];
  const rows = orders.map((o) =>
    [o.id, o.city, o.channel, o.amount, o.status, "fictional sample data"].map(csvField).join(","),
  );
  return [header.join(","), ...rows].join("\r\n") + "\r\n";
}
