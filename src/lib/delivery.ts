import places from "@/data/dfw-places.json";
import { TENANT, formatCents, type DeliveryZone } from "@/lib/tenant";

/**
 * Delivery fee estimate. Same structure the delivery apps use: a base fee that
 * includes the first miles, plus a rate per extra mile. Areas Chef has already
 * priced (ordering.deliveryZones) keep Chef's rate. Always an estimate: the
 * kitchen agrees the final fee with the customer, so it is never charged here.
 * Runs offline from ZIP/city center points; no address leaves the browser.
 */
export type DeliveryEstimate =
  | {
      status: "ok";
      /** "ZIP 75023" or a city name. */
      label: string;
      minCents: number;
      maxCents: number;
      /** Approximate road miles from the kitchen. */
      miles: number;
      /** Set when the fee is Chef's own quoted rate for the area. */
      zone: DeliveryZone | null;
    }
  | { status: "far"; label: string };

/** What the customer said about the estimate, shared by the page, checkout and chat. */
export interface DeliveryPlan {
  place: string;
  answer: "ok" | "offer" | null;
  offerCents: number | null;
}

export const EMPTY_PLAN: DeliveryPlan = { place: "", answer: null, offerCents: null };
export const MAX_OFFER_CENTS = 50000;

const RULE = TENANT.ordering.deliveryEstimate;
const ZIPS = places.zips as unknown as Record<string, [number, number]>;
const fold = (x: string) => x.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const CITIES = Object.entries(places.cities as unknown as Record<string, [number, number]>).map(([name, at]) => ({
  name,
  at,
  re: new RegExp(`(?<![a-z])${fold(name).replace(/[^a-z0-9 ]/g, ".")}(?![a-z])`, "g"),
}));

function roadMiles([lat, lng]: [number, number]): number {
  const rad = Math.PI / 180;
  const a =
    Math.sin(((lat - RULE.originLat) * rad) / 2) ** 2 +
    Math.cos(RULE.originLat * rad) * Math.cos(lat * rad) * Math.sin(((lng - RULE.originLng) * rad) / 2) ** 2;
  return 2 * 3958.8 * Math.asin(Math.sqrt(a)) * RULE.roadFactor;
}

/** The city named last wins ("500 Irving Blvd, Dallas" is Dallas); on a tie, the longer name. */
function findCity(text: string) {
  let best: { name: string; at: [number, number]; end: number } | null = null;
  for (const c of CITIES) {
    for (const hit of text.matchAll(c.re)) {
      const end = hit.index + hit[0].length;
      if (!best || end > best.end || (end === best.end && c.name.length > best.name.length)) best = { name: c.name, at: c.at, end };
    }
  }
  return best;
}

/** Null when the text has no ZIP or DFW city we recognize. */
export function estimateDelivery(text: string): DeliveryEstimate | null {
  const q = fold(text).trim();
  const city = findCity(q);
  const zipHit = [...q.matchAll(/(?<!\d)\d{5}(?!\d)/g)].pop();
  // Five digits opening a longer address are a house number, not a ZIP.
  const zip = zipHit && !(zipHit.index === 0 && q.length > 5 && city) ? zipHit[0] : null;
  if (!zip && !city) return null;

  const zones = TENANT.ordering.deliveryZones;
  const zone =
    zones.find((z) => zip && z.zips.includes(zip)) ??
    zones.find((z) => city && z.match.includes(fold(city.name))) ??
    null;
  const at = (zip && ZIPS[zip]) || city?.at;
  const label = zip ? `ZIP ${zip}` : city!.name;
  if (!at) return { status: "far", label };

  const miles = Math.round(roadMiles(at));
  if (zone) return { status: "ok", label, minCents: zone.minCents, maxCents: zone.maxCents, miles, zone };
  if (miles > RULE.maxMiles) return { status: "far", label };
  const fee = RULE.baseCents + Math.max(0, miles - RULE.includedMiles) * RULE.perMileCents;
  const spread = RULE.rangePct / 100;
  return {
    status: "ok",
    label,
    minCents: Math.max(RULE.baseCents, Math.round((fee * (1 - spread)) / 100) * 100),
    maxCents: Math.ceil((fee * (1 + spread)) / 100) * 100,
    miles,
    zone: null,
  };
}

/** "$24–$30"; whole dollars drop the cents unless it is an exact quoted rate. */
export function feeRange(e: { minCents: number; maxCents: number }): string {
  return e.minCents === e.maxCents ? formatCents(e.minCents) : `${formatCents(e.minCents)}–${formatCents(e.maxCents)}`;
}

export function parseFeeOffer(text: string): number | null {
  const n = text.match(/(?<![\d.,])\d{1,3}(?:[.,]\d{1,2})?(?![\d])/)?.[0];
  if (!n) return null;
  const cents = Math.round(Number(n.replace(",", ".")) * 100);
  return cents <= MAX_OFFER_CENTS ? cents : null;
}

/** WhatsApp message a customer sends to settle the fee before ordering. */
export function feeMessage(plan: DeliveryPlan, locale: "en" | "es"): string {
  const e = estimateDelivery(plan.place);
  const es = locale === "es";
  const where = e?.label ?? plan.place.trim();
  let msg = es ? `¡Hola Chef! Pregunta sobre el delivery a ${where}.` : `Hi Chef! Question about delivery to ${where}.`;
  if (e?.status === "ok") msg += es ? ` La página estima ${feeRange(e)}.` : ` The site estimates ${feeRange(e)}.`;
  if (plan.answer === "offer" && plan.offerCents != null) {
    msg += es ? ` ¿Me lo puedes dejar en ${formatCents(plan.offerCents)}?` : ` Could you do ${formatCents(plan.offerCents)}?`;
  } else {
    msg += es ? " ¿Cuánto sería?" : " What would it be?";
  }
  return msg;
}
