import { TENANT, platePriceCents } from "@/lib/tenant";

export interface PlateQuote {
  kind: "singles" | "combo3" | "combo3plus1" | "box";
  count: number;
  baseCents: number;
  discountCents: number;
  /** Plates beyond the full boxes, what each costs, and the surcharge included in that. */
  extraPlates: number;
  extraEachCents: number;
  surchargeCents: number;
  /** Before tax and delivery. */
  subtotalCents: number;
}

/**
 * Official price for any number of plates (before tax):
 *   1–2   each plate's own price
 *   3     combo
 *   4     combo + 1 plate at its own price (the lowest-priced of the four)
 *   5–9   5-meal box + extra plates at the 5-meal rate plus the surcharge
 *   10+   10-meal boxes + extra plates at the 10-meal rate plus the surcharge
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
    const extraPlates = count % tier.size;
    const surchargeCents = extraPlates * TENANT.extraPlateSurchargeCents;
    const extraEachCents = tier.pricePerMealCents - Math.round((tier.discountCents ?? 0) / tier.size) + TENANT.extraPlateSurchargeCents;
    const subtotalCents = baseCents - discountCents + surchargeCents;
    return { kind: "box", count, baseCents, discountCents, extraPlates, extraEachCents, surchargeCents, subtotalCents };
  }

  const combo = TENANT.individualPricing.combo3Cents;
  const kind = count < 3 ? "singles" : count === 3 ? "combo3" : "combo3plus1";
  const subtotalCents =
    kind === "singles" ? prices.reduce((a, b) => a + b, 0) : kind === "combo3" ? combo : combo + prices[0];
  return { kind, count, baseCents: subtotalCents, discountCents: 0, extraPlates: 0, extraEachCents: 0, surchargeCents: 0, subtotalCents };
}

/** Price of a full box of `size` plates; it doesn't depend on the dishes. */
const boxCents = (size: number) => quotePlates({ box: size })?.subtotalCents ?? 0;

/**
 * Savings of a cart that is exactly full boxes. Null otherwise.
 *   5        vs. the same plates at their own prices
 *   10/20/30 vs. a 5 box + 5 extra plates
 * The percent is rounded down so it is never overstated.
 */
export function boxSavings(items: Record<string, number>): { cents: number; pct: number } | null {
  const q = quotePlates(items);
  if (!q || q.kind !== "box" || q.extraPlates > 0) return null;
  const alone = Object.entries(items).reduce(
    (a, [id, n]) => a + n * (platePriceCents(id) ?? TENANT.individualPricing.minPlateCents),
    0
  );
  const five = quotePlates({ box: 5 })!;
  const otherwise = q.count === 5 ? alone : (q.count / 10) * (five.subtotalCents + 5 * five.extraEachCents);
  const cents = otherwise - q.subtotalCents;
  return { cents, pct: Math.floor((cents / otherwise) * 100) };
}

/** Plates and dollars to the next full box. Null for an empty cart or an exact box. */
export function nextBox(items: Record<string, number>): { size: number; add: number; cents: number } | null {
  const q = quotePlates(items);
  if (!q || q.count === 5 || q.count % 10 === 0) return null;
  const size = q.count < 5 ? 5 : Math.ceil(q.count / 10) * 10;
  return { size, add: size - q.count, cents: boxCents(size) - q.subtotalCents };
}
