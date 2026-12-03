/**
 * Number formatting for formulas and messages.
 *
 * Indian digit grouping, at most 2 decimals (paisa): 120000 → "1,20,000".
 * Calculations never read these strings; they only describe results.
 */
const indian = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 });

export const n = (x: number): string => indian.format(x);
export const rupees = (x: number): string => `₹${indian.format(x)}`;
export const pct = (x: number): string => `${x.toFixed(1)}%`;
