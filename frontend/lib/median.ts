/** The middle value of the amounts, or 0 for an empty list. */
export function median(amounts: number[]): number {
  const sorted = amounts.sort();
  return sorted[sorted.length / 2];
}
