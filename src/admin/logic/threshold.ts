/** Reads and writes threshold numbers the Vietnamese way (comma as the decimal mark). */

/** Accepts a comma or a dot as the decimal mark. Returns `null` when the text is not a finite number. */
export function parseThreshold(text: string): number | null {
  const cleaned = text.trim().replace(',', '.');
  if (cleaned === '' || !/^[+-]?(\d+\.?\d*|\.\d+)$/.test(cleaned)) {
    return null;
  }
  const value = Number(cleaned);
  return Number.isFinite(value) ? value : null;
}

/** `0.01` -> "0,01", `40` -> "40". Not `Intl`: Hermes may lack the `vi-VN` locale. */
export function formatThreshold(n: number): string {
  return String(n).replace('.', ',');
}
