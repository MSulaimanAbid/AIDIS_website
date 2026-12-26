/**
 * @file Logic and data for the Retail analytics demo (company profile).
 *
 * What it does: 72 fictional orders, filtered by city and channel, comparing
 * delivered sales with returns, exportable as CSV.
 *
 * Why it exists: the dataset is generated deterministically so every visitor
 * and every test sees identical figures; the pure functions are unit-tested.
 */

export const cities = ["Karachi", "Lahore", "Islamabad", "Faisalabad"] as const;
export const channels = ["Website", "Instagram", "WhatsApp"] as const;
export type City = (typeof cities)[number];
export type Channel = (typeof channels)[number];
export type OrderStatus = "Delivered" | "Returned";

/** One fictional order (amount in PKR). */
export type RetailOrder = {
  id: string;
  city: City;
  channel: Channel;
  amount: number;
  status: OrderStatus;
};

// Six base prices per city/channel pair: 4 cities × 3 channels × 6 = 72 orders.
const baseAmounts = [2400, 3150, 1800, 4200, 2750, 3600];

/**
 * Generates the fixed sample dataset.
 *
 * Input: none.
 * Output: 72 orders with IDs R-1001…R-1072, amounts varied by city and channel,
 * and a deterministic mix of returns.
 *
 * Why: no randomness, so figures never change between visits or test runs.
 */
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

/** The visitor's filter choice; "all" means no filter on that field. */
export type RetailFilter = { city: City | "all"; channel: Channel | "all" };

/**
 * Applies the city and channel filters.
 *
 * Input: `orders`; `f`, the filter. Output: the matching orders.
 * Why: drives every figure and the CSV download for the current selection.
 */
export function filterOrders(orders: readonly RetailOrder[], f: RetailFilter): RetailOrder[] {
  return orders.filter(
    (o) =>
      (f.city === "all" || o.city === f.city) && (f.channel === "all" || o.channel === f.channel),
  );
}

/** Totals for a selection of orders. */
export type RetailSummary = {
  orderCount: number;
  deliveredCount: number;
  deliveredSales: number;
  returnedCount: number;
  returnedValue: number;
  /** Returned orders ÷ all orders in the selection; 0 when empty. */
  returnRate: number;
};

/**
 * Totals delivered sales and returns.
 *
 * Input: `orders`, any selection. Output: counts, sums and the return rate.
 * Why: the headline figures of the demo.
 */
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

/**
 * Summarises each city separately.
 *
 * Input: `orders`, a selection.
 * Output: one row per city (city name plus its RetailSummary), skipping cities with no orders.
 * Why: feeds the per-city comparison in the demo.
 */
export function summarizeByCity(orders: readonly RetailOrder[]) {
  return cities
    .map((city) => ({ city, ...summarize(orders.filter((o) => o.city === city)) }))
    .filter((row) => row.orderCount > 0);
}

/**
 * RFC 4180 field quoting, plus a guard against spreadsheet formula injection.
 *
 * Input: `value`, a cell value. Output: the CSV-safe text for that cell.
 * Why: values starting with =, +, -, @, tab or CR get a leading "'" so
 * spreadsheets do not run them as formulas; commas, quotes and line breaks are quoted.
 */
function csvField(value: string | number): string {
  let s = String(value);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/**
 * Builds the CSV download.
 *
 * Input: `orders`, the current selection.
 * Output: CSV text with a header row and CRLF line endings; every row is
 * labelled "fictional sample data".
 *
 * Why: lets visitors take the filtered orders into a spreadsheet.
 */
export function toCsv(orders: readonly RetailOrder[]): string {
  const header = ["order_id", "city", "channel", "amount_pkr", "status", "data_note"];
  const rows = orders.map((o) =>
    [o.id, o.city, o.channel, o.amount, o.status, "fictional sample data"].map(csvField).join(","),
  );
  return [header.join(","), ...rows].join("\r\n") + "\r\n";
}
