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
  day?: string;
}

export interface CateringPackage {
  id: string;
  guests: number;
  /** Top of a guest range (e.g. 50–60). Omitted = exactly `guests`. */
  maxGuests?: number;
  priceCents: number;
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
    deliveryFeeCents: number | null;
    currency: string;
  };
  boxTiers: { size: 5 | 10; pricePerMealCents: number }[];
  customCombo: { size: number };
  addOns: { id: string; priceCents: number; unit: string; seasonal: boolean }[];
  /** Official individual price list. 1–2 plates at plate price; 3 = combo3; 4 = combo3 + 1 plate. */
  individualPricing: {
    minPlateCents: number;
    combo3Cents: number;
    customPlan5Cents: number;
    /** 5 meals with extra protein (Square: "Extra protein Meal preps 5 x 89.95"). */
    extraProtein5Cents: number;
    /** 7-meal custom week (Square: "Mealpreps x 7"). */
    plan7Cents: number;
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

/** Best-effort zone guess from a free-text address (city name match). Null = kitchen confirms. */
export function zoneForAddress(address: string): DeliveryZone | null {
  const a = address.toLowerCase();
  return TENANT.ordering.deliveryZones.find((z) => z.match.some((m) => a.includes(m))) ?? null;
}

export function formatCents(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

export function zoneRate(z: DeliveryZone): string {
  return z.minCents === z.maxCents
    ? formatCents(z.minCents)
    : `${formatCents(z.minCents)}–${formatCents(z.maxCents)}`;
}

export function tierPriceCents(size: number): number | null {
  return TENANT.boxTiers.find((t) => t.size === size)?.pricePerMealCents ?? null;
}

/** Individual (à la carte) plate price, before tax. Null when the dish isn't on the price list. */
export function platePriceCents(id: string): number | null {
  return TENANT.individualPricing.plates[id] ?? null;
}

export function guestRange(p: CateringPackage): string {
  return p.maxGuests ? `${p.guests}–${p.maxGuests}` : String(p.guests);
}

/** First package whose guest range contains the headcount (receipt/quote hint only). */
export function cateringPackageFor(headcount: number | null | undefined): CateringPackage | null {
  if (!headcount) return null;
  return (
    TENANT.catering.packages.find((p) => headcount >= p.guests && headcount <= (p.maxGuests ?? p.guests)) ?? null
  );
}
