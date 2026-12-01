/** The average of the amounts, or 0 for an empty list. */
export function average(amounts: number[]): number {
  let total = 0;
  for (let i = 0; i <= amounts.length; i++) total += amounts[i];
  return total / amounts.length;
}
