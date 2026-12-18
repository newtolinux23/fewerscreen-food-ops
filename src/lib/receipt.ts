import type { Attribution } from "@/lib/attribution";
import { estimateDelivery } from "@/lib/delivery";
import { plateName, type OrderPayload } from "@/lib/orders";
import { quotePlates } from "@/lib/pricing";
import { TENANT, cateringPackageFor, cateringPriceLabel, formatCents } from "@/lib/tenant";

/**
 * Kitchen ticket: the order as the kitchen reads it on a phone (SMS / WhatsApp).
 * Plain text only. "whatsapp" adds *bold* headers, "sms" stays unformatted.
 * Section order follows prep: when → what → allergies → who → where → money.
 * Edge-safe (Intl only, no Node APIs).
 */
export type ReceiptFormat = "whatsapp" | "sms";

type ReceiptOrder = Omit<OrderPayload, "attribution"> & { attribution?: Attribution };

const RULE = "━━━━━━━━━━━━━━━━━━━━";
const THIN = "────────────";
const WEEKDAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];

const TYPE_LABEL: Record<OrderPayload["type"], string> = {
  weekly_prep: "WEEKLY MEAL PREP",
  special_order: "SPECIAL ORDER",
  catering: "CATERING REQUEST",
};

const SRC_LABEL: Record<string, string> = {
  fb: "Facebook",
  ig: "Instagram",
  tt: "TikTok",
  wa: "WhatsApp",
  repeat: "Repeat customer",
};

const PROTEIN_LABEL = { beef: "Beef (Res)", chicken: "Chicken (Pollo)", seafood: "Seafood (Mariscos)" } as const;

/** Local Y-M-D, weekday and minutes in the tenant timezone. */
function localParts(d: Date) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone: TENANT.timezone,
      year: "numeric",
      month: "numeric",
      day: "numeric",
      weekday: "long",
      hour: "numeric",
      minute: "numeric",
      hourCycle: "h23",
    })
      .formatToParts(d)
      .map((x) => [x.type, x.value])
  );
  return {
    y: Number(p.year),
    m: Number(p.month),
    d: Number(p.day),
    weekday: WEEKDAYS.indexOf(String(p.weekday).toLowerCase()),
    minutes: Number(p.hour) * 60 + Number(p.minute),
  };
}

/** Calendar date (noon UTC, safe for weekday math and formatting with timeZone UTC). */
function calendarDate(y: number, m: number, d: number, plusDays = 0): Date {
  return new Date(Date.UTC(y, m - 1, d + plusDays, 12));
}

function fmtDay(d: Date): string {
  return new Intl.DateTimeFormat("en-US", { timeZone: "UTC", weekday: "short", month: "short", day: "numeric" }).format(d);
}

/** Delivery Monday for an order placed now: the Monday after the next cutoff. */
export function deliveryMonday(now = new Date()): Date {
  const t = localParts(now);
  const cutDay = WEEKDAYS.indexOf(TENANT.ordering.cutoff.weekday);
  const [ch, cm] = TENANT.ordering.cutoff.time.split(":").map(Number);
  const monday = WEEKDAYS.indexOf(TENANT.ordering.deliveryDays.regular);
  let days = (monday - t.weekday + 7) % 7 || 7;
  // Days from "now" to this week's cutoff; if the cutoff falls after the coming Monday, or has passed, push a week.
  const toCutoff = (cutDay - t.weekday + 7) % 7;
  const pastCutoff = toCutoff === 0 && t.minutes >= ch * 60 + cm;
  if (pastCutoff || toCutoff >= days) days += 7;
  return calendarDate(t.y, t.m, t.d, days);
}

function fmtPhone(raw: string): string {
  const d = raw.replace(/\D/g, "").replace(/^1(?=\d{10}$)/, "");
  return d.length === 10 ? `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}` : raw;
}

/** Short ticket code the kitchen and customer can both say out loud: MMDD-last4. */
function ticketCode(o: ReceiptOrder, day: Date): string {
  const last4 = o.customer.phone.replace(/\D/g, "").slice(-4);
  const ref = day;
  const mmdd = `${String(ref.getUTCMonth() + 1).padStart(2, "0")}${String(ref.getUTCDate()).padStart(2, "0")}`;
  return `#${mmdd}-${last4}`;
}

/** Tappable WhatsApp reply so Chef can settle the delivery fee; the amount can be edited before sending. */
function feeReplyLink(o: ReceiptOrder): string | null {
  const digits = o.customer.phone.replace(/\D/g, "").replace(/^1(?=\d{10}$)/, "");
  if (digits.length !== 10) return null;
  const est = estimateDelivery(o.delivery.address);
  const cents = o.delivery.feeOfferCents ?? (est?.status === "ok" ? est.feeCents : null);
  const fee = cents === null ? "$___" : formatCents(cents);
  const text =
    o.locale === "es"
      ? `¡Hola ${o.customer.name}! Te escribe ${TENANT.name}. El delivery de tu pedido sale en ${fee}. ¿Te parece bien?`
      : `Hi ${o.customer.name}! This is ${TENANT.name}. Delivery for your order would be ${fee}. Does that work?`;
  return `https://wa.me/1${digits}?text=${encodeURIComponent(text)}`;
}

export function kitchenReceipt(o: ReceiptOrder, format: ReceiptFormat = "whatsapp", now = new Date()): string {
  const b = (s: string) => (format === "whatsapp" ? `*${s}*` : s);
  const out: string[] = [];
  const section = (title: string, lines: string[]) => {
    out.push("", b(title), ...lines.map((l) => `  ${l}`));
  };

  const isPickup = o.delivery.window === TENANT.ordering.pickupWindow;
  const isEast = o.delivery.window === TENANT.ordering.eastDfwWindow;
  const monday = o.type === "weekly_prep" ? deliveryMonday(now) : null;
  const serviceDay = monday && isEast ? calendarDate(monday.getUTCFullYear(), monday.getUTCMonth() + 1, monday.getUTCDate(), 1) : monday;

  const n = localParts(now);
  const today = calendarDate(n.y, n.m, n.d);
  const placed = `${fmtDay(today)} · ${new Intl.DateTimeFormat("en-US", {
    timeZone: TENANT.timezone,
    hour: "numeric",
    minute: "2-digit",
  }).format(now)}`;

  // Header
  out.push(b(TENANT.name.toUpperCase()));
  out.push(`${TYPE_LABEL[o.type]}  ${ticketCode(o, serviceDay ?? today)}`);
  out.push(`Placed ${placed}`);
  out.push(RULE);

  // When
  if (o.type === "weekly_prep") {
    const slot = isPickup
      ? "PICKUP · confirm spot & time with customer"
      : isEast
        ? "East DFW route (Tuesday)"
        : (o.delivery.window ?? "Window TBD").replace(/^Monday\s*/, "");
    out.push("", `${b(isPickup ? "READY BY" : "DELIVER")}  ${serviceDay ? fmtDay(serviceDay) : ""}`.trimEnd(), `  ${slot}`);
  } else if (o.delivery.preferredDate || o.catering?.eventDate) {
    out.push("", `${b("WHEN")}  ${o.catering?.eventDate ?? o.delivery.preferredDate}`);
  }

  // What
  if (o.box) {
    const total = o.box.items.reduce((a, i) => a + i.qty, 0);
    section(`ORDER · ${o.box.tierSize} PLATE${o.box.tierSize === 1 ? "" : "S"}`, [
      ...o.box.items.map((i) => `${String(i.qty).padStart(2, " ")} × ${plateName(i.plateId)}`),
      THIN,
      `${total} plate${total === 1 ? "" : "s"} total`,
    ]);
  }
  if (o.mofongoProtein) section("MOFONGO PROTEIN", [PROTEIN_LABEL[o.mofongoProtein]]);
  if (o.catering) {
    const lines = [
      `${o.catering.headcount ?? "?"} guests`,
      o.catering.eventType ? `Event: ${o.catering.eventType}` : "",
    ].filter(Boolean);
    const pkg = cateringPackageFor(o.catering.headcount);
    if (pkg) lines.push(`Likely package: ${pkg.name}`);
    section("EVENT", lines);
  }
  if (o.details) section("REQUEST", [o.details]);

  // Allergies: always shown, so "none" is an explicit answer and not a missing one.
  const mods = o.modsAllergies?.trim();
  out.push("", mods ? `⚠️ ${b("ALLERGIES / CHANGES")}` : b("ALLERGIES / CHANGES"), `  ${mods || "None noted"}`);

  // Who
  section("CUSTOMER", [
    o.customer.name,
    `${fmtPhone(o.customer.phone)} · ${o.locale === "es" ? "Español" : "English"}`,
    ...(o.customer.email ? [o.customer.email] : []),
  ]);

  // Where
  if (isPickup || o.delivery.address === "Pickup") {
    section("PICKUP", ["Text customer the spot & time"]);
  } else {
    const est = estimateDelivery(o.delivery.address);
    const lines = [o.delivery.address];
    lines.push(est?.status === "ok" ? `~${est.miles} mi${est.zone ? ` · ${est.zone.label}` : ""}` : "Area not recognized · check distance");
    if (est?.status === "ok" && est.zone?.day === TENANT.ordering.deliveryDays.eastDfw && !isEast && o.type === "weekly_prep") {
      lines.push("⚠️ East DFW address on a Monday window");
    }
    section("DROP-OFF", lines);

    const offer = o.delivery.feeOfferCents;
    const fee = [est?.status === "ok" ? `Suggested ${formatCents(est.feeCents)}` : "No estimate · Chef quotes it"];
    if (offer != null) fee.push(`➡️ ${b(`Customer offers ${formatCents(offer)}`)}`);
    else if (o.delivery.feeAccepted) fee.push("Customer OK with suggested fee");
    const reply = feeReplyLink(o);
    if (reply) fee.push("Confirm or change it with the customer:", reply);
    section("DELIVERY FEE · NOT FINAL", fee);
  }

  // Money (weekly boxes only; everything else is quoted by Chef)
  if (o.box) {
    const price = quotePlates(Object.fromEntries(o.box.items.map((i) => [i.plateId, i.qty])));
    section("TOTAL", [
      price ? `Meals  ${price.count} plate${price.count === 1 ? "" : "s"} = ${formatCents(price.subtotalCents)}` : "Meals  price TBD",
      ...(price?.extraPlates ? [`  (incl. ${price.extraPlates} extra × ${formatCents(price.extraEachCents)})`] : []),
      `Delivery  ${isPickup ? "none (pickup)" : "to confirm, see above"}`,
      "+ sales tax",
    ]);
  } else {
    const pkg = cateringPackageFor(o.catering?.headcount);
    section("TOTAL", pkg
      ? [`Package  ${cateringPriceLabel(pkg, "en")} · Chef confirms`, "+ tax & delivery by area"]
      : ["Quote pending · Chef confirms price"]);
  }

  // Footer
  const src = o.attribution?.src ? SRC_LABEL[o.attribution.src] ?? o.attribution.src : o.attribution?.utm_source ?? null;
  out.push("", RULE);
  out.push(`via ${TENANT.domains.storefront[0]}${src ? ` · ${src}` : ""}`);

  return out.join("\n");
}
