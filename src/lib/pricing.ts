import { TENANT, tierTotal, platePriceCents } from "@/lib/tenant";

export interface PlateQuote {
  kind: "singles" | "combo3" | "combo3plus1" | "box";
  count: number;
  /** Fixed box this count is priced as. Null for 1–4 plates. */
  boxSize: 5 | 10 | null;
  baseCents: number;
  discountCents: number;
  /** Before tax and delivery. */
  subtotalCents: number;
}

/**
 * Official price for a set of plates (before tax):
 *   1–2  each plate's own price
 *   3    combo
 *   4    combo + 1 plate at its own price (the lowest-priced of the four)
 *   5    5-meal box
 *   6–10 10-meal box (base minus the automatic discount)
 * Null for an empty box or more than 10 plates (custom combo, quoted by Chef).
 */
export function quotePlates(items: Record<string, number>): PlateQuote | null {
  const prices = Object.entries(items)
    .flatMap(([id, qty]) => Array<number>(Math.max(0, qty)).fill(platePriceCents(id) ?? TENANT.individualPricing.minPlateCents))
    .sort((a, b) => a - b);
  const count = prices.length;
  if (count === 0 || count > 10) return null;

  if (count < 5) {
    const combo = TENANT.individualPricing.combo3Cents;
    const subtotalCents =
      count < 3 ? prices.reduce((a, b) => a + b, 0) : count === 3 ? combo : combo + prices[0];
    return {
      kind: count < 3 ? "singles" : count === 3 ? "combo3" : "combo3plus1",
      count,
      boxSize: null,
      baseCents: subtotalCents,
      discountCents: 0,
      subtotalCents,
    };
  }

  const boxSize = count === 5 ? 5 : 10;
  const tier = tierTotal(boxSize);
  return tier && { kind: "box", count, boxSize, ...tier };
}
