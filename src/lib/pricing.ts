import { TENANT, platePriceCents } from "@/lib/tenant";

export interface PlateQuote {
  kind: "singles" | "combo3" | "combo3plus1" | "box";
  count: number;
  baseCents: number;
  discountCents: number;
  /** Before tax and delivery. */
  subtotalCents: number;
}

/**
 * Official price for any number of plates (before tax):
 *   1–2   each plate's own price
 *   3     combo
 *   4     combo + 1 plate at its own price (the lowest-priced of the four)
 *   5–9   5-meal rate per plate
 *   10+   10-meal rate per plate (base minus the automatic discount)
 * Null for an empty cart or more than maxPlatesPerOrder.
 */
export function quotePlates(items: Record<string, number>): PlateQuote | null {
  const prices = Object.entries(items)
    .flatMap(([id, qty]) => Array<number>(Math.max(0, qty)).fill(platePriceCents(id) ?? TENANT.individualPricing.minPlateCents))
    .sort((a, b) => a - b);
  const count = prices.length;
  if (count === 0 || count > TENANT.maxPlatesPerOrder) return null;

  const tier = TENANT.boxTiers.filter((t) => t.size <= count).sort((a, b) => b.size - a.size)[0];
  if (tier) {
    const baseCents = count * tier.pricePerMealCents;
    const discountCents = Math.round(((tier.discountCents ?? 0) * count) / tier.size);
    return { kind: "box", count, baseCents, discountCents, subtotalCents: baseCents - discountCents };
  }

  const combo = TENANT.individualPricing.combo3Cents;
  const kind = count < 3 ? "singles" : count === 3 ? "combo3" : "combo3plus1";
  const subtotalCents =
    kind === "singles" ? prices.reduce((a, b) => a + b, 0) : kind === "combo3" ? combo : combo + prices[0];
  return { kind, count, baseCents: subtotalCents, discountCents: 0, subtotalCents };
}
