// Fixed locale so server-rendered and browser-rendered numbers are identical.
const number = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
const percent = new Intl.NumberFormat("en-US", { style: "percent", maximumFractionDigits: 1 });

export const formatNumber = (n: number) => number.format(n);
export const formatPKR = (n: number) => `PKR ${number.format(n)}`;
export const formatPercent = (ratio: number) => percent.format(ratio);
