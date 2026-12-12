// Vietnamese number format for the admin dashboards: "." groups thousands, "," starts the decimals.
// Written by hand on purpose: [Unverified] Hermes may lack the `vi-VN` locale, so no locale API is used.

/** 1284 -> "1.284". Rounds to a whole number. */
export function formatInt(n: number): string {
  const rounded = Math.round(Math.abs(n));
  const grouped = String(rounded).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return n < 0 && rounded !== 0 ? `-${grouped}` : grouped;
}

/** 4.8 -> "4,8%". `digits` is the number of decimals (0 gives "5%"). */
export function formatPercent(n: number, digits = 1): string {
  const [whole, decimals] = Math.abs(n).toFixed(digits).split('.');
  const sign = n < 0 && Number(whole + (decimals ?? '')) !== 0 ? '-' : '';
  return `${sign}${whole}${decimals ? `,${decimals}` : ''}%`;
}

/** -0.6 -> "↓ 0,6%", 0.3 -> "↑ 0,3%". The screen adds " so tuần trước". */
// ASSUMPTION: a change of exactly 0 reads "↑ 0,0%"; the design only draws a fall and a rise.
export function formatDelta(n: number): string {
  return `${n < 0 ? '↓' : '↑'} ${formatPercent(Math.abs(n))}`;
}
