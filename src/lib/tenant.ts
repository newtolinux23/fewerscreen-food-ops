import cooper from "../../tenants/cooper.json";

export type OrderType = "weekly_prep" | "special_order" | "catering";
export type MofongoProtein = "beef" | "chicken" | "seafood";
export type AttributionSrc = "fb" | "ig" | "tt" | "wa" | "repeat";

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
    deliveryWindows: string[];
    deliveryFeeCents: number | null;
    currency: string;
  };
  boxTiers: { size: 5 | 10 | 15; pricePerMealCents: number }[];
  mofongoProteins: MofongoProtein[];
  soups: string[];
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

export function tierPriceCents(size: number): number | null {
  return TENANT.boxTiers.find((t) => t.size === size)?.pricePerMealCents ?? null;
}
