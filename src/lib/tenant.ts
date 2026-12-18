import cooper from "../../tenants/cooper.json";

export type OrderType = "weekly_prep" | "special_order" | "catering";
export type MofongoProtein = "beef" | "chicken" | "seafood";
export type AttributionSrc = "fb" | "ig" | "tt" | "wa" | "repeat";

export interface DeliveryZone {
  id: string;
  label: string;
  labelEs: string;
  minCents: number;
  maxCents: number;
  /** Lowercase city names matched against the customer's address. */
  match: string[];
  zips: string[];
  day?: string;
}

export interface CateringPackage {
  id: string;
  /** Headcount the price is for. Null = not tied to a headcount (e.g. pernil). */
  guests: number | null;
  /** Starting price, never a final quote. */
  priceCents: number;
  /** Approximate per-person rate shown next to the price. */
  perPersonCents?: number;
  name: string;
  nameEs: string;
}

export interface TenantConfig {
  id: string;
  name: string;
  domains: { storefront: string[]; ops: string };
  contact: {
    email: string;
    phone: string;
    phoneE164: string;
    instagram: string;
    instagramUrl: string;
    serviceArea: string;
    city: string;
    region: string;
    country: string;
  };
  locale: { default: "en" | "es"; supported: ("en" | "es")[] };
  timezone: string;
  ordering: {
    cutoff: { weekday: string; time: string };
    cookDays: string[];
    deliveryDay: string;
    deliveryDays: { regular: string; eastDfw: string };
    /** General route span; customers pick a 3-hour window inside it. */
    routeHours: string;
    deliveryWindows: string[];
    deliveryWindowsEs: Record<string, string>;
    pickupWindow: string;
    eastDfwWindow: string;
    /** Quoted rates by area. Shown as estimates; the kitchen confirms the fee by address/ZIP. */
    deliveryZones: DeliveryZone[];
    /** Fee formula for areas without a quoted rate. See src/lib/delivery.ts. */
    deliveryEstimate: {
      originLat: number;
      originLng: number;
      /** Straight-line to road distance. */
      roadFactor: number;
      baseCents: number;
      includedMiles: number;
      perMileCents: number;
      rangePct: number;
      maxMiles: number;
    };
    deliveryFeeCents: number | null;
    currency: string;
  };
  /** Largest cart a customer can check out alone; above this Chef quotes it. */
  maxPlatesPerOrder: number;
  /** Box total = size × pricePerMealCents − discountCents. The per-plate rate also applies to counts between and above the sizes. */
  boxTiers: { size: 5 | 10; pricePerMealCents: number; discountCents?: number }[];
  customCombo: { size: number };
  addOns: { id: string; priceCents: number; unit: string; seasonal: boolean }[];
  /** Official individual price list. 1–2 plates at plate price; 3 = combo3; 4 = combo3 + 1 plate. */
  individualPricing: {
    minPlateCents: number;
    combo3Cents: number;
    breakfastCents: number;
    plates: Record<string, number>;
  };
  catering: { minGuests: number; packages: CateringPackage[] };
  mofongoProteins: MofongoProtein[];
  soups: { status: "available" | "coming_soon"; items: string[] };
  attribution: {
    srcValues: AttributionSrc[];
    utmKeys: string[];
    clickIdKeys: string[];
  };
  content: { reviewsConfirmed: boolean };
  media: { heroVideo: string | null; ogImage: string };
}

/**
 * Build-time tenant config (no runtime fs access, edge-safe).
 * Phase 2: resolve by request host -> tenant id, same shape.
 */
export const TENANT = cooper as TenantConfig;

export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ?? `https://${TENANT.domains.storefront[0]}`;

export function formatCents(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

export function zoneRate(z: DeliveryZone): string {
  return z.minCents === z.maxCents
    ? formatCents(z.minCents)
    : `${formatCents(z.minCents)}–${formatCents(z.maxCents)}`;
}

/** Box price before tax and delivery: base, automatic discount and subtotal. */
export function tierTotal(size: number): { baseCents: number; discountCents: number; subtotalCents: number } | null {
  const t = TENANT.boxTiers.find((x) => x.size === size);
  if (!t) return null;
  const baseCents = t.size * t.pricePerMealCents;
  const discountCents = t.discountCents ?? 0;
  return { baseCents, discountCents, subtotalCents: baseCents - discountCents };
}

/** Effective per-plate price, after any automatic box discount. */
export function tierPriceCents(size: number): number | null {
  const t = tierTotal(size);
  return t && t.subtotalCents / size;
}

/** Individual (à la carte) plate price, before tax. Null when the dish isn't on the price list. */
export function platePriceCents(id: string): number | null {
  return TENANT.individualPricing.plates[id] ?? null;
}

/** "Starting at $160 (~$16/person)". Whole dollars drop the cents. */
export function cateringPriceLabel(p: CateringPackage, locale: "en" | "es"): string {
  const usd = (c: number) => formatCents(c).replace(/\.00$/, "");
  const from = `${locale === "es" ? "Desde" : "Starting at"} ${usd(p.priceCents)}`;
  return p.perPersonCents
    ? `${from} (~${usd(p.perPersonCents)}/${locale === "es" ? "persona" : "person"})`
    : from;
}

/** Package priced for exactly this headcount (receipt/quote hint only). */
export function cateringPackageFor(headcount: number | null | undefined): CateringPackage | null {
  if (!headcount) return null;
  return TENANT.catering.packages.find((p) => p.guests === headcount) ?? null;
}
