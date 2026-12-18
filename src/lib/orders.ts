import { EMPTY_ATTRIBUTION, normalizeSrc, type Attribution } from "@/lib/attribution";
import { WEEKLY_MENU } from "@/data/storefront";
import { MAX_OFFER_CENTS, estimateDelivery, feeRange } from "@/lib/delivery";
import { quotePlates } from "@/lib/pricing";
import {
  TENANT,
  formatCents,
  type MofongoProtein,
  type OrderType,
} from "@/lib/tenant";

export interface OrderItem {
  plateId: string;
  qty: number;
}

/** Client -> /api/checkout | /api/orders. Prices are never trusted from the client. */
export interface OrderPayload {
  type: OrderType;
  locale: "en" | "es";
  customer: { name: string; phone: string; email?: string | null };
  delivery: {
    address: string;
    window: string | null;
    preferredDate?: string | null;
    /** Fee the customer proposes instead of the estimate. Chef decides; never charged automatically. */
    feeOfferCents?: number | null;
    /** Customer said the estimate works. */
    feeAccepted?: boolean;
  };
  /** tierSize = number of plates in the order (any count up to maxPlatesPerOrder). */
  box?: { tierSize: number; items: OrderItem[] } | null;
  mofongoProtein?: MofongoProtein | null;
  modsAllergies?: string | null;
  details?: string | null;
  catering?: {
    headcount: number | null;
    eventDate: string | null;
    eventType: string | null;
  } | null;
  attribution: Attribution;
  /** Honeypot. Real users never fill it. */
  website?: string;
}

export interface PricedOrder extends OrderPayload {
  tenantId: string;
  /** Adds the server-side fee estimate for the kitchen (stored in orders.raw). */
  delivery: OrderPayload["delivery"] & { feeEstimate: { minCents: number; maxCents: number } | null };
  subtotalCents: number | null;
  deliveryFeeCents: number | null;
}

type Result<T> = { ok: true; value: T } | { ok: false; error: string };

const ORDER_TYPES: OrderType[] = ["weekly_prep", "special_order", "catering"];
const PLATE_IDS = new Set(WEEKLY_MENU.map((p) => p.id));

function str(v: unknown, max: number): string | null {
  if (typeof v !== "string") return null;
  const t = v.trim();
  return t ? t.slice(0, max) : null;
}

export function validateOrder(body: unknown): Result<PricedOrder> {
  if (!body || typeof body !== "object") return { ok: false, error: "invalid_body" };
  const b = body as Record<string, unknown>;

  if (typeof b.website === "string" && b.website.length > 0) {
    return { ok: false, error: "rejected" };
  }

  const type = b.type as OrderType;
  if (!ORDER_TYPES.includes(type)) return { ok: false, error: "invalid_type" };
  const locale = b.locale === "es" ? "es" : "en";

  const c = (b.customer ?? {}) as Record<string, unknown>;
  const name = str(c.name, 120);
  const phone = str(c.phone, 40);
  if (!name || !phone || phone.replace(/\D/g, "").length < 10) {
    return { ok: false, error: "missing_contact" };
  }

  const d = (b.delivery ?? {}) as Record<string, unknown>;
  const window = str(d.window, 60);
  const isPickup = window === TENANT.ordering.pickupWindow;
  const address = str(d.address, 300) ?? (isPickup ? "Pickup" : null);
  if (!address) return { ok: false, error: "missing_address" };
  if (type === "weekly_prep" && (!window || !TENANT.ordering.deliveryWindows.includes(window))) {
    return { ok: false, error: "invalid_window" };
  }

  const est = isPickup ? null : estimateDelivery(address);
  const offer = d.feeOfferCents;
  const feeOfferCents =
    !isPickup && Number.isInteger(offer) && (offer as number) >= 0 && (offer as number) <= MAX_OFFER_CENTS ? (offer as number) : null;

  let box: PricedOrder["box"] = null;
  let subtotalCents: number | null = null;
  if (type === "weekly_prep") {
    const bx = (b.box ?? {}) as Record<string, unknown>;
    const tierSize = Number(bx.tierSize);
    const rawItems = Array.isArray(bx.items) ? bx.items : [];
    const items: OrderItem[] = [];
    for (const it of rawItems) {
      const r = it as Record<string, unknown>;
      const plateId = String(r.plateId ?? "");
      const qty = Math.floor(Number(r.qty));
      if (!PLATE_IDS.has(plateId) || !(qty > 0 && qty <= TENANT.maxPlatesPerOrder)) {
        return { ok: false, error: "invalid_items" };
      }
      items.push({ plateId, qty });
    }
    const total = items.reduce((a, i) => a + i.qty, 0);
    if (total === 0 || total !== tierSize) return { ok: false, error: "box_incomplete" };
    const counts: Record<string, number> = {};
    for (const i of items) counts[i.plateId] = (counts[i.plateId] ?? 0) + i.qty;
    const price = quotePlates(counts);
    if (!price) return { ok: false, error: "invalid_items" };
    box = { tierSize, items };
    subtotalCents = price.subtotalCents;
  }

  const mp = b.mofongoProtein;
  const mofongoProtein =
    typeof mp === "string" && (TENANT.mofongoProteins as string[]).includes(mp)
      ? (mp as MofongoProtein)
      : null;
  if (box?.items.some((i) => i.plateId === "volcan-mofongo") && !mofongoProtein) {
    return { ok: false, error: "missing_mofongo_protein" };
  }

  let catering: PricedOrder["catering"] = null;
  if (type === "catering") {
    const ct = (b.catering ?? {}) as Record<string, unknown>;
    const headcount = Math.floor(Number(ct.headcount));
    catering = {
      headcount: headcount > 0 && headcount < 5000 ? headcount : null,
      eventDate: str(ct.eventDate, 60),
      eventType: str(ct.eventType, 120),
    };
  }

  const a = (b.attribution ?? {}) as Record<string, unknown>;
  const attribution: Attribution = { ...EMPTY_ATTRIBUTION };
  for (const k of Object.keys(EMPTY_ATTRIBUTION) as (keyof Attribution)[]) {
    (attribution as unknown as Record<string, string | null>)[k] = str(a[k], 300);
  }
  attribution.src = normalizeSrc(attribution.src);

  return {
    ok: true,
    value: {
      tenantId: TENANT.id,
      type,
      locale,
      customer: { name, phone, email: str(c.email, 160) },
      delivery: {
        address,
        window,
        preferredDate: str(d.preferredDate, 60),
        feeOfferCents,
        feeAccepted: !isPickup && feeOfferCents === null && d.feeAccepted === true,
        feeEstimate: est?.status === "ok" ? { minCents: est.minCents, maxCents: est.maxCents } : null,
      },
      box,
      mofongoProtein,
      modsAllergies: str(b.modsAllergies, 1000),
      details: str(b.details, 2000),
      catering,
      attribution,
      subtotalCents,
      deliveryFeeCents: type === "weekly_prep" ? TENANT.ordering.deliveryFeeCents : null,
    },
  };
}

export function plateName(id: string, locale: "en" | "es" = "en"): string {
  return WEEKLY_MENU.find((p) => p.id === id)?.[locale].name ?? id;
}

/** One-line kitchen summary used for Square notes and the SMS fallback. */
export function kitchenSummary(o: Omit<OrderPayload, "attribution"> & { attribution?: Attribution }): string {
  const parts: string[] = [`[${o.type}]`, o.customer.name, o.customer.phone];
  if (o.box) {
    parts.push(
      `${o.box.tierSize} plates: ` +
        o.box.items.map((i) => `${i.qty}x ${plateName(i.plateId)}`).join(", ")
    );
  }
  if (o.mofongoProtein) parts.push(`Mofongo: ${o.mofongoProtein}`);
  if (o.catering) {
    parts.push(
      `Catering: ${o.catering.headcount ?? "?"} ppl, ${o.catering.eventDate ?? "date tbd"}, ${o.catering.eventType ?? ""}`.trim()
    );
  }
  if (o.details) parts.push(`Request: ${o.details}`);
  if (o.modsAllergies) parts.push(`Mods/allergies: ${o.modsAllergies}`);
  if (o.delivery.window) parts.push(o.delivery.window);
  if (o.delivery.preferredDate) parts.push(`When: ${o.delivery.preferredDate}`);
  parts.push(`Addr: ${o.delivery.address}`);
  if (o.delivery.window !== TENANT.ordering.pickupWindow) {
    const est = estimateDelivery(o.delivery.address);
    if (est?.status === "ok") parts.push(`Delivery est ${feeRange(est)}`);
    if (o.delivery.feeOfferCents != null) parts.push(`offers ${formatCents(o.delivery.feeOfferCents)}`);
  }
  if (o.attribution?.src) parts.push(`src=${o.attribution.src}`);
  return parts.join(" | ");
}
