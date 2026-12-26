/**
 * @file Number formatting helpers used by the demos and pages.
 *
 * Why it exists: a fixed locale so server-rendered and browser-rendered numbers
 * are identical (otherwise React reports a hydration mismatch).
 */

// Fixed locale so server-rendered and browser-rendered numbers are identical.
const number = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
const percent = new Intl.NumberFormat("en-US", { style: "percent", maximumFractionDigits: 1 });

/**
 * Formats a whole number with thousands separators.
 *
 * Input: `n`, a number. Output: e.g. 12345.6 → "12,346".
 * Why: one consistent number style across the site.
 */
export const formatNumber = (n: number) => number.format(n);

/**
 * Formats an amount in Pakistani rupees.
 *
 * Input: `n`, an amount. Output: e.g. 2500 → "PKR 2,500".
 * Why: prices in the demos are shown in PKR.
 */
export const formatPKR = (n: number) => `PKR ${number.format(n)}`;

/**
 * Formats a ratio as a percentage.
 *
 * Input: `ratio`, e.g. 0.125. Output: "12.5%" (at most one decimal).
 * Why: shows rates and shares consistently.
 */
export const formatPercent = (ratio: number) => percent.format(ratio);
