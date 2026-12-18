"use client";

import { AnimatePresence, m, useReducedMotion } from "framer-motion";
import {
  ChefHat,
  Globe,
  MessageCircle,
  Plus,
  SendHorizontal,
  Sparkles,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
  BRAND_CONTACT,
  BOX_TIERS,
  COPY,
  CUSTOM_COMBO_SIZE,
  FULL_MENU,
  INDIVIDUAL_PRICING,
  WHATSAPP_URL,
  boxDeal,
  builderQuote,
  cartCount,
  fillCart,
  platePrice,
  platesLabel,
  whatsappHref,
  windowLabel,
  type ChatIntent,
  type Locale,
} from "@/data/storefront";
import { captureAttribution, getAttribution, type Attribution } from "@/lib/attribution";
import { estimateDelivery, feeMessage, parseFeeOffer, type DeliveryEstimate, type DeliveryPlan } from "@/lib/delivery";
import { plateName, type OrderPayload } from "@/lib/orders";
import { quotePlates } from "@/lib/pricing";
import { kitchenReceipt } from "@/lib/receipt";
import {
  TENANT,
  cateringPriceLabel,
  formatCents,
  type MofongoProtein,
  type OrderType,
} from "@/lib/tenant";

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

type ActionType =
  | "follow-up"
  | "answer"
  | "start"
  | "fill-box"
  | "empty-cart"
  | "pick-myself"
  | "submit"
  | "restart"
  | "link";

interface ChatAction {
  label: string;
  type: ActionType;
  tierSize?: number;
  prompt?: string;
  path?: OrderType;
  href?: string;
}

interface ChatMessage {
  id: string;
  sender: "ai" | "user";
  text: string;
  actions?: ChatAction[];
}

type StepKey =
  | "box"
  | "details"
  | "eventType"
  | "headcount"
  | "eventDate"
  | "mofongo"
  | "mods"
  | "window"
  | "when"
  | "address"
  | "fee"
  | "contact"
  | "review";

interface Draft {
  boxConfirmed: boolean;
  boxSnapshot: Record<string, number> | null;
  mofongoProtein: MofongoProtein | null;
  modsAllergies: string | null;
  window: string | null;
  preferredDate: string | null;
  address: string | null;
  /** Answered the fee estimate: an offer in cents, or null offer = fine with it. */
  feeAnswered: boolean;
  feeOfferCents: number | null;
  name: string | null;
  phone: string | null;
  details: string | null;
  headcount: number | null;
  eventDate: string | null;
  eventType: string | null;
}

interface Intake {
  path: OrderType;
  step: StepKey;
  draft: Draft;
}

interface BilingualAIChatDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  locale: Locale;
  onLocaleChange: (locale: Locale) => void;
  pendingPrompt: string | null;
  onConsumePendingPrompt: () => void;
  onSetBox: (counts: Record<string, number>) => void;
  boxItems: Record<string, number>;
  /** Place and fee answer from the page's delivery estimator. */
  deliveryPlan: DeliveryPlan;
}

const EMPTY_DRAFT: Draft = {
  boxConfirmed: false,
  boxSnapshot: null,
  mofongoProtein: null,
  modsAllergies: null,
  window: null,
  preferredDate: null,
  address: null,
  feeAnswered: false,
  feeOfferCents: null,
  name: null,
  phone: null,
  details: null,
  headcount: null,
  eventDate: null,
  eventType: null,
};

const WINDOWS = TENANT.ordering.deliveryWindows;
const PICKUP = TENANT.ordering.pickupWindow;
const EAST_DFW = TENANT.ordering.eastDfwWindow;
const ROUTE_HOURS = TENANT.ordering.routeHours;
const NO_MODS = "none";
const CONFIRM_RE = /^(confirm my weekly order|confirmar mi pedido semanal):/i;

const FROM_FEE = formatCents(TENANT.ordering.deliveryEstimate.baseCents);

const DELIVERY_WORDS = /(deliver|env[ií]o|entreg|tarifa|\bfee\b|\bzip\b|domicilio|llevan)/;

/** Estimate sentence for a place, always framed as approximate. */
function estimateLine(e: DeliveryEstimate, locale: Locale): string {
  if (e.status === "far") return COPY[locale].delivery.far(e.label);
  const miles = L(locale, `about ${e.miles} miles`, `unas ${e.miles} millas`);
  return L(
    locale,
    `Delivery to ${e.label} (${miles}) is approximately ${formatCents(e.feeCents)}.`,
    `El delivery a ${e.label} (${miles}) sale aproximadamente en ${formatCents(e.feeCents)}.`
  );
}

/** Reuse the fee answer given on the page when it was for the same area as this address. */
function withPlan(d: Draft, plan: DeliveryPlan): Draft {
  if (d.feeAnswered || !d.address || d.address === "Pickup" || !plan.answer) return d;
  if (plan.answer === "offer" && plan.offerCents === null) return d;
  const a = estimateDelivery(d.address);
  const b = estimateDelivery(plan.place);
  if (a?.status !== "ok" || b?.status !== "ok" || a.feeCents !== b.feeCents) return d;
  return { ...d, feeAnswered: true, feeOfferCents: plan.offerCents };
}

const extraEach = (n: number) => formatCents(quotePlates({ any: n })?.extraEachCents ?? 0);

function cateringLine(locale: Locale): string {
  const pk = TENANT.catering.packages
    .map((p) => `• ${L(locale, p.name, p.nameEs)}: ${cateringPriceLabel(p, locale)}`)
    .join("\n");
  return L(
    locale,
    `Catering starts at ${TENANT.catering.minGuests} people:\n${pk}\n\nThose are starting prices, plus tax and delivery by area. The final price depends on proteins, sides and service style.`,
    `El catering empieza desde ${TENANT.catering.minGuests} personas:\n${pk}\n\nSon precios iniciales, más impuestos y delivery según el área. El total final depende de proteínas, acompañamientos y estilo de servicio.`
  );
}

/* ------------------------------------------------------------------ */
/* Parsing helpers                                                     */
/* ------------------------------------------------------------------ */

const L = (locale: Locale, en: string, es: string) => (locale === "es" ? es : en);

function parseProtein(q: string): MofongoProtein | null {
  if (/(beef|res|carne)/.test(q)) return "beef";
  if (/(chicken|pollo)/.test(q)) return "chicken";
  if (/(seafood|marisco|shrimp|camar)/.test(q)) return "seafood";
  return null;
}

function proteinLabel(p: MofongoProtein, locale: Locale) {
  const map = {
    beef: ["Beef", "Res"],
    chicken: ["Chicken", "Pollo"],
    seafood: ["Seafood", "Mariscos"],
  } as const;
  return map[p][locale === "es" ? 1 : 0];
}

function parseWindow(raw: string): string | null {
  const exact = WINDOWS.find((w) => raw.includes(w) || raw.includes(windowLabel(w, "es")));
  if (exact) return exact;
  const q = raw.toLowerCase();
  if (/pick ?up|recog|buscar/.test(q)) return PICKUP;
  if (/tues|martes|east|este|heath|forney/.test(q)) return EAST_DFW;
  if (/\b11\b|lunch|mediod|almuerzo|late morning/.test(q)) return WINDOWS[1] ?? null;
  if (/\b8\b|morning|mañana|temprano|early/.test(q)) return WINDOWS[0] ?? null;
  return null;
}

const PHONE_RE = /(\+?1[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}/;

function parseContact(raw: string): { name: string | null; phone: string | null } {
  const match = raw.match(PHONE_RE);
  const phone = match ? match[0].trim() : null;
  const name = (match ? raw.replace(match[0], " ") : raw)
    .replace(/\b(my name is|i'm|im|me llamo|soy|name|nombre|phone|tel|cel|number|número)\b[:\s]*/gi, " ")
    .replace(/[,;|·-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return { name: name.length >= 2 ? name.slice(0, 120) : null, phone };
}

function isYes(q: string) {
  return /^(y|yes|yeah|yep|sure|ok|okay|si|sí|dale|claro|perfect|looks good|confirm|confirmar|correct|correcto)\b/.test(q);
}

function isCancel(q: string) {
  return /^(cancel|cancelar|start over|empezar de nuevo|reset|reiniciar)\b/.test(q);
}

const fold = (x: string) => x.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

const dishKey = (name: string) => fold(name.split(/[(/]/)[0]).trim();
const firstWord = (name: string) => dishKey(name).split(" ")[0];

/** A catalog dish named in the message (accent-insensitive): full name first, then a unique first word ("pernil"). */
function findDish(q: string) {
  const f = fold(q);
  const full = FULL_MENU.find((d) => {
    const key = dishKey(d.name);
    return key.length > 3 && f.includes(key);
  });
  if (full) return full;
  const words = new Set(f.split(/[^a-z]+/));
  const unique = FULL_MENU.filter(
    (d) => words.has(firstWord(d.name)) && FULL_MENU.filter((o) => firstWord(o.name) === firstWord(d.name)).length === 1
  );
  return unique.length === 1 ? unique[0] : undefined;
}

function detectIntent(q: string): ChatIntent | "mofongo" | "prices" | null {
  if (DELIVERY_WORDS.test(q) && /(price|precio|cost|cuesta|cuanto|cuánto|how much|negoti|negoci|\$)/.test(q) && !/cater/.test(q) && !/^(special order|orden especial):/.test(q))
    return "delivery";
  if (!/^(special order|orden especial):/.test(q) && /(price|precio|cost|cuesta|cuanto|cuánto|how much|\$)/.test(q))
    return "prices";
  if (/(cater|office|oficina|clinic|clínica|dealership|concesionario|event|evento|party|fiesta|guest|invitad)/.test(q))
    return "catering";
  if (/(custom|special|especial|personaliz|macro|mid-week|entre semana|mitad|combo|breakfast|desayuno|coquito|add-on|single|suelto)/.test(q))
    return "special_order";
  if (/(soup|sopa|mondongo|caldo)/.test(q)) return "soups";
  if (/(weekly|semanal|\bbox\b|caja)/.test(q)) return "weekly_prep";
  if (/(mofongo|volc)/.test(q)) return "mofongo";
  if (/(deliver|env[ií]o|negoti|negoci|monday|lunes|tuesday|martes|entreg|fee|tarifa|window|ventana|cutoff|viernes|friday|pick ?up|recog|zip|zone|zona|area|área)/.test(q))
    return "delivery";
  if (/(menu|menú|plate|plato|\b(5|10)\b)/.test(q)) return "weekly_prep";
  return null;
}

/* ------------------------------------------------------------------ */
/* Intake flow                                                         */
/* ------------------------------------------------------------------ */

function stepsFor(path: OrderType, d: Draft, liveBox: Record<string, number>): StepKey[] {
  const box = d.boxSnapshot ?? liveBox;
  if (path === "weekly_prep") {
    return [
      "box",
      ...((box["volcan-mofongo"] ?? 0) > 0 ? (["mofongo"] as StepKey[]) : []),
      "mods",
      "window",
      "address",
      "fee",
      "contact",
      "review",
    ];
  }
  if (path === "special_order") {
    return [
      "details",
      ...(d.details && /mofongo|volc/i.test(d.details) ? (["mofongo"] as StepKey[]) : []),
      "mods",
      "when",
      "address",
      "fee",
      "contact",
      "review",
    ];
  }
  return ["eventType", "headcount", "eventDate", "mods", "address", "fee", "contact", "review"];
}

function satisfied(step: StepKey, d: Draft): boolean {
  switch (step) {
    case "box":
      return d.boxConfirmed;
    case "mofongo":
      return d.mofongoProtein !== null;
    case "mods":
      return d.modsAllergies !== null;
    case "window":
      return d.window !== null;
    case "when":
      return d.preferredDate !== null;
    case "address":
      return d.address !== null;
    case "fee":
      return d.feeAnswered || d.window === PICKUP || d.address === "Pickup";
    case "contact":
      return d.name !== null && d.phone !== null;
    case "details":
      return d.details !== null;
    case "eventType":
      return d.eventType !== null;
    case "headcount":
      return d.headcount !== null;
    case "eventDate":
      return d.eventDate !== null;
    case "review":
      return false;
  }
}

function nextStep(path: OrderType, d: Draft, liveBox: Record<string, number>): StepKey {
  return stepsFor(path, d, liveBox).find((s) => !satisfied(s, d)) ?? "review";
}

function buildPayload(
  intake: Intake,
  locale: Locale,
  liveBox: Record<string, number>
): OrderPayload {
  const d = intake.draft;
  const items = Object.entries(liveBox)
    .filter(([, qty]) => qty > 0)
    .map(([plateId, qty]) => ({ plateId, qty }));
  return {
    type: intake.path,
    locale,
    customer: { name: d.name ?? "", phone: d.phone ?? "" },
    delivery: {
      address: d.address ?? "",
      window: d.window,
      preferredDate: d.preferredDate,
      feeOfferCents: d.window === PICKUP ? null : d.feeOfferCents,
      feeAccepted: d.feeAnswered && d.feeOfferCents === null,
    },
    box: intake.path === "weekly_prep" ? { tierSize: cartCount(liveBox), items } : null,
    mofongoProtein: d.mofongoProtein,
    modsAllergies: d.modsAllergies === NO_MODS ? null : d.modsAllergies,
    details: d.details,
    catering:
      intake.path === "catering"
        ? { headcount: d.headcount, eventDate: d.eventDate, eventType: d.eventType }
        : null,
    attribution: getAttribution(),
  };
}

function textKitchenActions(
  locale: Locale,
  payload: Omit<OrderPayload, "attribution"> & { attribution?: Attribution }
): ChatAction[] {
  const digits = TENANT.contact.phoneE164.replace(/\D/g, "");
  return [
    {
      label: "WhatsApp",
      type: "link",
      href: `https://wa.me/${digits}?text=${encodeURIComponent(kitchenReceipt(payload, "whatsapp"))}`,
    },
    {
      label: L(locale, "Text it to the kitchen", "Enviarlo por texto"),
      type: "link",
      href: `sms:${TENANT.contact.phoneE164}?&body=${encodeURIComponent(kitchenReceipt(payload, "sms"))}`,
    },
  ];
}

function boxLines(items: Record<string, number>, locale: Locale) {
  return Object.entries(items)
    .filter(([, q]) => q > 0)
    .map(([id, q]) => `• ${q}× ${plateName(id, locale)}`)
    .join("\n");
}

function questionFor(
  step: StepKey,
  intake: Intake,
  locale: Locale,
  liveBox: Record<string, number>
): { text: string; actions?: ChatAction[] } {
  const d = intake.draft;
  switch (step) {
    case "box": {
      const quote = builderQuote(liveBox, locale);
      const deal = boxDeal(liveBox, locale);
      const pick: ChatAction = { label: L(locale, "I'll pick them", "Los escojo yo"), type: "pick-myself" };
      if (quote.count === 0) {
        return {
          text: L(
            locale,
            "Your cart is empty. Pick any dishes and any number of plates, or I can start you with a mix of this week's menu.",
            "Tu carrito está vacío. Escoge los platos y la cantidad que quieras, o te armo una mezcla del menú de esta semana."
          ),
          actions: [
            pick,
            ...BOX_TIERS.map((b) => ({ label: L(locale, `Mix of ${b.size}`, `Mezcla de ${b.size}`), type: "fill-box" as const, tierSize: b.size })),
          ],
        };
      }
      return {
        text: L(
          locale,
          `Here's your order, ${platesLabel(quote.count, locale)} for ${quote.total}:\n${boxLines(liveBox, locale)}${deal ? `\n\n${deal.text}` : ""}\n\nLook good?`,
          `Así va tu pedido, ${platesLabel(quote.count, locale)} por ${quote.total}:\n${boxLines(liveBox, locale)}${deal ? `\n\n${deal.text}` : ""}\n\n¿Todo bien así?`
        ),
        actions: [
          { label: L(locale, "Looks good", "Así está perfecto"), type: "answer", prompt: L(locale, "Looks good", "Sí, perfecto") },
          ...(deal?.fillTo ? [{ label: COPY[locale].boxPreview.upgrade(deal.fillTo), type: "fill-box" as const, tierSize: deal.fillTo }] : []),
          { label: L(locale, "Let me change plates", "Quiero cambiar platos"), type: "pick-myself" },
          { label: COPY[locale].boxPreview.clear, type: "empty-cart" },
        ],
      };
    }
    case "mofongo":
      return {
        text: L(
          locale,
          "For your Volcan Mofongo — beef, chicken, or seafood? All three come in our homemade criollo sauce.",
          "Para tu Volcán Mofongo — ¿res, pollo o mariscos? Los tres van en nuestra salsa criolla casera."
        ),
        actions: (["beef", "chicken", "seafood"] as MofongoProtein[]).map((p) => ({
          label: proteinLabel(p, locale),
          type: "answer" as const,
          prompt: proteinLabel(p, locale),
        })),
      };
    case "mods":
      return {
        text: L(
          locale,
          intake.path === "catering"
            ? "Any allergies or dietary needs in the group? Shellfish, gluten, dairy, no pork — tell me and the kitchen will plan around it."
            : "Any allergies or changes we should know about? No onions, no pork, extra rice, light sauce… just tell me like you'd tell family.",
          intake.path === "catering"
            ? "¿Alguien del grupo tiene alergias o dieta especial? Mariscos, gluten, lácteos, sin cerdo… dime y la cocina lo planifica."
            : "¿Alergias o cambios que debamos saber? Sin cebolla, sin cerdo, más arroz, poca salsa… dímelo como se lo dirías a la familia."
        ),
        actions: [
          { label: L(locale, "No allergies, all good", "Ninguna, todo bien"), type: "answer", prompt: L(locale, "No allergies", "Ninguna") },
        ],
      };
    case "window":
      return {
        text: L(
          locale,
          `How do you want it? The Monday route runs ${ROUTE_HOURS} in 3-hour windows. Heath, Forney & nearby East DFW go on the Tuesday route. Or pick it up free.`,
          `¿Cómo lo quieres? La ruta del lunes va de ${ROUTE_HOURS} en ventanas de 3 horas. Heath, Forney y el Este de DFW van en la ruta del martes. O recógelo gratis.`
        ),
        actions: WINDOWS.map((w) => ({ label: windowLabel(w, locale), type: "answer" as const, prompt: windowLabel(w, locale) })),
      };
    case "when":
      return {
        text: L(
          locale,
          `When do you need it? Regular drops are Monday (Tuesday for East DFW), or free pickup. Mid-week works too for special orders — just tell me the day.`,
          `¿Para cuándo lo necesitas? Las entregas regulares son el lunes (martes en el Este de DFW), o pickup gratis. Para órdenes especiales también podemos entre semana — dime el día.`
        ),
        actions: WINDOWS.map((w) => ({
          label: windowLabel(w, locale),
          type: "answer" as const,
          prompt: windowLabel(w, locale),
        })),
      };
    case "address":
      return {
        text: L(
          locale,
          intake.path === "catering"
            ? "What's the address for the event? (Street, city and ZIP, plus any gate code or suite.)"
            : "What address are we bringing it to? Street, city and ZIP, plus any apartment, gate code or suite number.",
          intake.path === "catering"
            ? "¿Cuál es la dirección del evento? (Calle, ciudad y ZIP, más código de portón o suite.)"
            : "¿A qué dirección te lo llevamos? Calle, ciudad y ZIP, más apartamento, código de portón o suite."
        ),
      };
    case "fee": {
      const e = estimateDelivery(d.address ?? "");
      const propose: ChatAction = { label: COPY[locale].delivery.propose, type: "answer", prompt: COPY[locale].delivery.propose };
      if (e?.status !== "ok") {
        return {
          text: L(
            locale,
            "I can't estimate delivery to that address. Chef will send you a price, or you can tell me what you'd like to pay.",
            "No puedo estimar el delivery a esa dirección. El Chef te manda un precio, o me dices cuánto quisieras pagar."
          ),
          actions: [
            { label: L(locale, "Chef can send me a price", "Que el Chef me dé precio"), type: "answer", prompt: L(locale, "Chef can send me a price", "Que el Chef me dé precio") },
            propose,
          ],
        };
      }
      return {
        text: `${estimateLine(e, locale)}${e.zone?.day === TENANT.ordering.deliveryDays.eastDfw ? ` ${COPY[locale].delivery.tuesday}` : ""}\n\n${L(
          locale,
          "That's the suggested fee, and Chef confirms it with you. Does that work, or would you like to propose another amount?",
          "Es el precio sugerido, y el Chef lo confirma contigo. ¿Te parece bien, o quieres proponer otra cantidad?"
        )}`,
        actions: [{ label: COPY[locale].delivery.accept, type: "answer", prompt: COPY[locale].delivery.accept }, propose],
      };
    }
    case "contact":
      return {
        text: L(
          locale,
          "Last thing — your name and the best number to text you?",
          "Último detalle — ¿tu nombre y el mejor número para textearte?"
        ),
      };
    case "details":
      return {
        text: L(
          locale,
          `Tell me what you have in mind — a ${CUSTOM_COMBO_SIZE}-meal combo (usually 10 lunches + 5 breakfasts), a custom plan, breakfasts ($9.99), coquito (seasonal), custom macros, a mid-week drop, whatever you need.`,
          `Cuéntame qué tienes en mente — un combo de ${CUSTOM_COMBO_SIZE} (normalmente 10 almuerzos + 5 desayunos), un plan personalizado, desayunos ($9.99), coquito (de temporada), macros a la medida, entrega entre semana, lo que necesites.`
        ),
      };
    case "eventType":
      return {
        text: L(
          locale,
          "¡Qué bueno! What are we catering?",
          "¡Qué bueno! ¿Para qué es el catering?"
        ),
        actions: [
          L(locale, "Office lunch", "Almuerzo de oficina"),
          L(locale, "Clinic / medical team", "Clínica / equipo médico"),
          L(locale, "Dealership sales day", "Día de ventas (concesionario)"),
          L(locale, "Family party", "Fiesta familiar"),
        ].map((label) => ({ label, type: "answer" as const, prompt: label })),
      };
    case "headcount":
      return {
        text: L(locale, "About how many people are we feeding?", "¿Para cuántas personas, más o menos?"),
        actions: ["10", "15", "25", "50"].map((n) => ({ label: n, type: "answer" as const, prompt: n })),
      };
    case "eventDate":
      return {
        text: L(
          locale,
          "What date and time is it? (Give us at least a week's notice for bigger groups.)",
          "¿Qué fecha y hora es? (Para grupos grandes, avísanos con una semana por lo menos.)"
        ),
      };
    case "review": {
      const payload = buildPayload(intake, locale, liveBox);
      const lines: string[] = [];
      if (intake.path === "weekly_prep") {
        lines.push(`${platesLabel(cartCount(liveBox), locale)}:`, boxLines(liveBox, locale));
      }
      if (d.details) lines.push(`${L(locale, "Request", "Pedido")}: ${d.details}`);
      if (d.eventType) lines.push(`${L(locale, "Event", "Evento")}: ${d.eventType} · ${d.headcount ?? "?"} ${L(locale, "people", "personas")} · ${d.eventDate ?? ""}`);
      if (d.mofongoProtein) lines.push(`Volcan Mofongo: ${proteinLabel(d.mofongoProtein, locale)}`);
      lines.push(`${L(locale, "Allergies/changes", "Alergias/cambios")}: ${d.modsAllergies === NO_MODS ? L(locale, "none", "ninguna") : d.modsAllergies}`);
      if (d.window) lines.push(`${L(locale, "Delivery", "Entrega")}: ${windowLabel(d.window, locale)}`);
      if (d.preferredDate) lines.push(`${L(locale, "When", "Cuándo")}: ${d.preferredDate}`);
      if (d.window === PICKUP) {
        lines.push(L(locale, "Pickup — Chef texts you the spot and time.", "Pickup — el Chef te textea el lugar y la hora."));
      } else {
        lines.push(`${L(locale, "Address", "Dirección")}: ${d.address}`);
        const est = d.address ? estimateDelivery(d.address) : null;
        const zone = est?.status === "ok" ? est.zone : null;
        const about = est?.status === "ok" ? formatCents(est.feeCents) : null;
        lines.push(
          d.feeOfferCents !== null
            ? L(
                locale,
                `Delivery fee: you offer ${formatCents(d.feeOfferCents)}${about ? ` (suggested ${about})` : ""}. Chef confirms it with you.`,
                `Delivery: ofreces ${formatCents(d.feeOfferCents)}${about ? ` (sugerido ${about})` : ""}. El Chef lo confirma contigo.`
              )
            : about
              ? L(locale, `Delivery fee: approximately ${about}. Chef confirms it with you.`, `Delivery: aproximadamente ${about}. El Chef lo confirma contigo.`)
              : L(locale, "Delivery fee: Chef will send you a price.", "Delivery: el Chef te manda el precio.")
        );
        if (zone?.day === "tuesday" && d.window && d.window !== EAST_DFW) {
          lines.push(L(locale, "Heads up: your area is on the Tuesday East DFW route.", "Ojo: tu área va en la ruta del martes (Este de DFW)."));
        }
      }
      if (intake.path === "weekly_prep") {
        lines.push(
          d.window === PICKUP
            ? L(locale, `Meals: ${builderQuote(liveBox, locale).total} + tax`, `Platos: ${builderQuote(liveBox, locale).total} + impuestos`)
            : L(locale, `Meals: ${builderQuote(liveBox, locale).total} + tax & delivery`, `Platos: ${builderQuote(liveBox, locale).total} + impuestos y delivery`)
        );
      }
      lines.push(`${L(locale, "Contact", "Contacto")}: ${d.name} · ${d.phone}`);
      return {
        text: `${L(locale, "Here's what I'm sending the kitchen:", "Esto es lo que le paso a la cocina:")}\n\n${lines.join("\n")}`,
        actions: [
          {
            label:
              intake.path === "weekly_prep"
                ? L(locale, "Place my order", "Enviar mi pedido")
                : L(locale, "Send it to the kitchen", "Enviar a la cocina"),
            type: "submit",
          },
          { label: L(locale, "Start over", "Empezar de nuevo"), type: "restart" },
          ...textKitchenActions(locale, payload),
        ],
      };
    }
  }
}

/** Apply a free-text answer to the current step. Returns a re-ask hint on failure. */
function applyAnswer(
  intake: Intake,
  raw: string,
  locale: Locale
): { draft: Draft; retry?: string } {
  const d = { ...intake.draft };
  const q = raw.toLowerCase().trim();
  switch (intake.step) {
    case "box":
      if (isYes(q)) {
        d.boxConfirmed = true;
        return { draft: d };
      }
      return { draft: d, retry: L(locale, "Tap “Looks good” when your order is ready, or change your plates.", "Toca “Así está perfecto” cuando tu pedido esté listo, o cambia tus platos.") };
    case "mofongo": {
      const p = parseProtein(q);
      if (!p) return { draft: d, retry: L(locale, "Beef, chicken, or seafood?", "¿Res, pollo o mariscos?") };
      d.mofongoProtein = p;
      return { draft: d };
    }
    case "mods":
      // Only a bare "no"/"none" counts as no mods; "no onions", "no shellfish" are real mods.
      d.modsAllergies = /^(no|none|nope|nada|ninguna|ninguno|n\/a|no allergies|sin alergias|all good|todo bien|no allergies,? all good|ninguna,? todo bien)[\s.!]*$/.test(q)
        ? NO_MODS
        : raw.trim().slice(0, 1000);
      return { draft: d };
    case "window": {
      const w = parseWindow(raw);
      if (!w) return { draft: d, retry: L(locale, `Pick one: ${WINDOWS.join(", ")}`, `Escoge una: ${WINDOWS.join(", ")}`) };
      d.window = w;
      if (w === PICKUP) d.address = d.address ?? "Pickup";
      return { draft: d };
    }
    case "when":
      d.preferredDate = raw.trim().slice(0, 60);
      d.window = parseWindow(raw);
      if (d.window === PICKUP) d.address = d.address ?? "Pickup";
      return { draft: d };
    case "address":
      if (raw.trim().length < 8 || !/\d/.test(raw)) {
        return { draft: d, retry: L(locale, "I need the full street address with the number and ZIP so the driver finds you.", "Necesito la dirección completa con número y ZIP para que el chofer te encuentre.") };
      }
      d.address = raw.trim().slice(0, 300);
      return { draft: d };
    case "fee": {
      const offer = parseFeeOffer(q);
      if (offer !== null) {
        d.feeOfferCents = offer;
        d.feeAnswered = true;
        return { draft: d };
      }
      if (isYes(q) || /(works|that's fine|fine|good|parece bien|est[aá] bien|chef can|que el chef)/.test(q)) {
        d.feeOfferCents = null;
        d.feeAnswered = true;
        return { draft: d };
      }
      return { draft: d, retry: L(locale, "How much would you like to pay for delivery? Type an amount, like $20, and Chef will accept it or suggest another.", "¿Cuánto quisieras pagar por el delivery? Escribe una cantidad, como $20, y el Chef la acepta o te propone otra.") };
    }
    case "contact": {
      const c = parseContact(raw);
      if (c.phone) d.phone = c.phone;
      if (c.name) d.name = c.name;
      if (!d.phone) return { draft: d, retry: L(locale, "What's the best phone number to text you?", "¿Cuál es el mejor número para textearte?") };
      if (!d.name) return { draft: d, retry: L(locale, "And what name should we put on the order?", "¿Y a nombre de quién va la orden?") };
      return { draft: d };
    }
    case "details":
      if (q.length < 3) return { draft: d, retry: L(locale, "Tell me a little more?", "¿Me cuentas un poco más?") };
      d.details = raw.trim().slice(0, 2000);
      return { draft: d };
    case "eventType":
      d.eventType = raw.trim().slice(0, 120);
      return { draft: d };
    case "headcount": {
      const n = parseInt(q.match(/\d+/)?.[0] ?? "", 10);
      if (!(n > 0)) return { draft: d, retry: L(locale, "Just a rough number is fine — how many people?", "Un número aproximado está bien — ¿cuántas personas?") };
      d.headcount = n;
      return { draft: d };
    }
    case "eventDate":
      d.eventDate = raw.trim().slice(0, 60);
      return { draft: d };
    case "review":
      return { draft: d };
  }
}

const ERROR_STEP: Record<string, (d: Draft) => Draft> = {
  box_incomplete: (d) => ({ ...d, boxConfirmed: false, boxSnapshot: null }),
  missing_mofongo_protein: (d) => ({ ...d, mofongoProtein: null }),
  invalid_window: (d) => ({ ...d, window: null }),
  missing_address: (d) => ({ ...d, address: null, feeAnswered: false, feeOfferCents: null }),
  missing_contact: (d) => ({ ...d, name: null, phone: null }),
};

/* ------------------------------------------------------------------ */
/* Informational replies (outside an active intake)                    */
/* ------------------------------------------------------------------ */

function startAction(locale: Locale, path: OrderType): ChatAction {
  const labels: Record<OrderType, [string, string]> = {
    weekly_prep: ["Start my weekly box", "Armar mi caja semanal"],
    special_order: ["Start a special order", "Hacer una orden especial"],
    catering: ["Start a catering quote", "Pedir cotización de catering"],
  };
  return { label: L(locale, ...labels[path]), type: "start", path };
}

function infoReply(
  intent: "soups" | "mofongo" | "delivery" | "prices" | null,
  locale: Locale,
  q = ""
): { text: string; actions?: ChatAction[] } {
  if (intent === "prices") {
    const P = INDIVIDUAL_PRICING;
    const boxes = BOX_TIERS.map((t) =>
      L(
        locale,
        `${t.size} meals $${(t.size * t.pricePerMeal).toFixed(2)} ($${t.pricePerMeal.toFixed(2)}/plate). ${t.en.perk}`,
        `${t.size} platos $${(t.size * t.pricePerMeal).toFixed(2)} ($${t.pricePerMeal.toFixed(2)}/plato). ${t.es.perk}`
      )
    ).join("\n• ");
    const dish = findDish(q);
    const dp = dish ? platePrice(dish.id) : null;
    const dishLine =
      dish && dp !== null
        ? L(
            locale,
            `${dish.name}: $${dp.toFixed(2)} single — ${dish.en.sides}.\n\n`,
            `${dish.name}: $${dp.toFixed(2)} suelto — ${dish.es.sides}.\n\n`
          )
        : "";
    return {
      text:
        dishLine +
        L(
          locale,
          `How pricing works (+ tax):\n• ${boxes}\n• Extra plates: ${extraEach(6)} each after 5, ${extraEach(11)} after 10\n• 1–2 plates: individual price (from $${P.minPlate.toFixed(2)})\n• 3-plate combo: $${P.combo3.toFixed(2)}\n• 4 plates: 3-plate combo + 1 plate at its own price\n• Custom plans: get a quote on WhatsApp\n\nFor delivery, tell me your ZIP or city and I'll estimate it. Pickup is free. Every dish and price is under "Full Menu & Prices" on the page.`,
          `Así son los precios (+ impuestos):\n• ${boxes}\n• Platos extra: ${extraEach(6)} c/u después de 5, ${extraEach(11)} después de 10\n• 1–2 platos: precio individual (desde $${P.minPlate.toFixed(2)})\n• Combo de 3 platos: $${P.combo3.toFixed(2)}\n• 4 platos: combo de 3 + 1 plato a su precio individual\n• Planes personalizados: cotiza por WhatsApp\n\nPara el delivery, dime tu ZIP o ciudad y te lo estimo. El pickup es gratis. Todos los platos y precios están en "Menú y Precios" en la página.`
        ),
      actions: [
        startAction(locale, "weekly_prep"),
        startAction(locale, "special_order"),
        { label: COPY[locale].catalog.customPlansCta, type: "link", href: WHATSAPP_URL },
      ],
    };
  }
  if (intent === "soups") {
    return {
      text: L(
        locale,
        "Puerto Rican soups are coming soon:\n• Mondongo\n• Sopa de pollo\n• Sopa de res\n\nThey're not on the menu yet. In the meantime, check out this week's plates or ask Chef about a special order.",
        "Las sopas puertorriqueñas vienen muy pronto:\n• Mondongo\n• Sopa de pollo\n• Sopa de res\n\nTodavía no están en el menú. Mientras tanto, mira los platos de esta semana o pregúntale al Chef por una orden especial."
      ),
      actions: [startAction(locale, "weekly_prep"), startAction(locale, "special_order")],
    };
  }
  if (intent === "mofongo") {
    return {
      text: L(
        locale,
        "Volcán Mofongo is special order only. It's not on the weekly menu or in the boxes. Ask Chef on WhatsApp.",
        "El Volcán Mofongo es solo por pedido especial. No está en el menú semanal ni en las cajas. Pregúntale al Chef por WhatsApp."
      ),
      actions: [
        { label: COPY[locale].menuSection.specialOrderAsk, type: "link", href: whatsappHref(COPY[locale].menuSection.specialOrderMessage) },
        startAction(locale, "weekly_prep"),
      ],
    };
  }
  if (intent === "delivery") {
    return {
      text: L(
        locale,
        `How the week works:\n• Order by Friday 8 PM\n• We cook Saturday & Sunday\n• Monday route ${ROUTE_HOURS}, in 3-hour windows (e.g. 8–11 AM or 11 AM–2 PM)\n• Tuesday route for East DFW (Heath, Forney & nearby)\n• Free pickup available\n\nDelivery starts around ${FROM_FEE}, depending on distance. Tell me your ZIP or city for a suggested fee. You can propose another fee and Chef confirms it.\n\nSpecial orders or mid-week deliveries? Coordinate them with Chef here or on WhatsApp. No subscription — order the weeks you want.`,
        `Así funciona la semana:\n• Ordena antes del viernes 8 PM\n• Cocinamos sábado y domingo\n• Ruta del lunes ${ROUTE_HOURS}, en ventanas de 3 horas (ej. 8–11 AM o 11 AM–2 PM)\n• Ruta del martes para el Este de DFW (Heath, Forney y cerca)\n• Pickup gratis disponible\n\nEl delivery empieza en unos ${FROM_FEE}, según la distancia. Dime tu ZIP o ciudad y te sugiero un precio. Puedes proponer otro y el Chef lo confirma.\n\n¿Órdenes especiales o entregas entre semana? Coordínalas con el Chef aquí o por WhatsApp. Sin suscripción — ordenas las semanas que quieras.`
      ),
      actions: [startAction(locale, "weekly_prep"), startAction(locale, "special_order")],
    };
  }
  return {
    text: L(
      locale,
      `I can get you set up three ways — pick one, or call/text us at ${BRAND_CONTACT.phone}.`,
      `Te ayudo de tres maneras — escoge una, o llámanos/textéanos al ${BRAND_CONTACT.phone}.`
    ),
    actions: [
      startAction(locale, "weekly_prep"),
      startAction(locale, "special_order"),
      startAction(locale, "catering"),
    ],
  };
}

const INTRO: Record<OrderType, [string, string]> = {
  weekly_prep: [
    "Let's put your weekly order together. Order any number of plates: 3 for $45.00, 5 for $70.00, or 10 for $130.00 (best value), + tax & delivery.",
    "Vamos a armar tu pedido semanal. Ordena la cantidad que quieras: 3 por $45.00, 5 por $70.00 o 10 por $130.00 (lo que más rinde), + impuestos y delivery.",
  ],
  special_order: [
    "Special orders are what we love. A few quick questions and Chef will confirm price and timing by text.",
    "Las órdenes especiales son lo nuestro. Unas preguntitas y el Chef te confirma precio y entrega por texto.",
  ],
  catering: [
    `Let's get your catering quote going. ${cateringLine("en")} A few details and Chef will text you a quote.`,
    `Vamos con tu cotización de catering. ${cateringLine("es")} Unos detalles y el Chef te manda la cotización por texto.`,
  ],
};

/* ------------------------------------------------------------------ */
/* Component                                                           */
/* ------------------------------------------------------------------ */

export function BilingualAIChatDrawer({
  open,
  onOpenChange,
  locale,
  onLocaleChange,
  pendingPrompt,
  onConsumePendingPrompt,
  onSetBox,
  boxItems,
  deliveryPlan,
}: BilingualAIChatDrawerProps) {
  const prefersReduced = useReducedMotion();
  const t = COPY[locale].chat;

  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    { id: "welcome", sender: "ai", text: COPY[locale].chat.greeting },
  ]);
  const [intake, setIntake] = useState<Intake | null>(null);

  const scrollEndRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<number | null>(null);
  const submittingRef = useRef(false);
  // Latest box/intake for handlers that run after async parent updates.
  const boxRef = useRef(boxItems);
  const intakeRef = useRef(intake);
  boxRef.current = boxItems;

  function setIntakeSync(next: Intake | null) {
    intakeRef.current = next;
    setIntake(next);
  }

  // Capture ?src= / UTM on first load; handle Square redirect back.
  useEffect(() => {
    captureAttribution();
    const params = new URLSearchParams(window.location.search);
    if (params.get("paid") === "1") {
      setMessages((prev) => [
        ...prev,
        {
          id: "paid",
          sender: "ai",
          text: L(
            locale,
            "¡Gracias! Your payment went through and your box is on the list for Monday. Chef will text you the day before with your delivery window.",
            "¡Gracias! Tu pago se procesó y tu caja está en la lista del lunes. El Chef te textea el día antes con tu ventana de entrega."
          ),
        },
      ]);
      onOpenChange(true);
      params.delete("paid");
      params.delete("ref");
      const qs = params.toString();
      window.history.replaceState(null, "", `${window.location.pathname}${qs ? `?${qs}` : ""}${window.location.hash}`);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync welcome greeting if conversation hasn't started yet and locale switches
  useEffect(() => {
    setMessages((prev) =>
      prev.length === 1 && prev[0].id === "welcome"
        ? [{ id: "welcome", sender: "ai", text: COPY[locale].chat.greeting }]
        : prev
    );
  }, [locale]);

  // Close drawer with Escape key for accessibility
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onOpenChange(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onOpenChange]);

  // Auto-scroll to latest message
  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({
      behavior: prefersReduced ? "auto" : "smooth",
    });
  }, [messages, isTyping, open, prefersReduced]);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  function pushAi(text: string, actions?: ChatAction[], delayed = true) {
    const add = () =>
      setMessages((prev) => [
        ...prev,
        { id: `a-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, sender: "ai", text, actions },
      ]);
    if (!delayed) {
      add();
      return;
    }
    setIsTyping(true);
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      add();
      setIsTyping(false);
    }, prefersReduced ? 120 : 520);
  }

  function pushUser(text: string) {
    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, sender: "user", text },
    ]);
  }

  /** Move the intake to its next unanswered step and ask it. */
  function advance(raw: Intake, liveBox = boxRef.current, lead?: string) {
    const next = { ...raw, draft: withPlan(raw.draft, deliveryPlan) };
    const step = nextStep(next.path, next.draft, liveBox);
    const moved = { ...next, step };
    setIntakeSync(moved);
    const q = questionFor(step, moved, locale, liveBox);
    pushAi(lead ? `${lead}\n\n${q.text}` : q.text, q.actions);
  }

  function startIntake(path: OrderType, prefill: Partial<Draft> = {}) {
    const fresh: Intake = { path, step: "box", draft: { ...EMPTY_DRAFT, ...prefill } };
    advance(fresh, boxRef.current, L(locale, ...INTRO[path]));
  }

  function sendUserMessage(text: string) {
    const trimmed = text.trim();
    if (!trimmed) return;
    pushUser(trimmed);
    setInput("");
    const q = trimmed.toLowerCase();
    const current = intakeRef.current;

    if (current) {
      if (isCancel(q)) {
        setIntakeSync(null);
        const r = infoReply(null, locale);
        pushAi(L(locale, "No problem, we can start fresh.", "Tranquilo, empezamos de nuevo.") + "\n\n" + r.text, r.actions);
        return;
      }
      if (current.step === "review") {
        if (isYes(q)) {
          void submitOrder();
          return;
        }
        pushAi(
          L(locale, "Want to send it as is, or start over?", "¿Lo envío así, o empezamos de nuevo?"),
          questionFor("review", current, locale, boxRef.current).actions
        );
        return;
      }
      if (current.step === "box" && cartCount(boxRef.current) === 0) {
        // "Looks good" on an empty cart: re-show the fill / pick options.
        const q2 = questionFor("box", current, locale, boxRef.current);
        pushAi(q2.text, q2.actions);
        return;
      }
      const { draft, retry } = applyAnswer(current, trimmed, locale);
      if (retry) {
        setIntakeSync({ ...current, draft });
        pushAi(retry, questionFor(current.step, current, locale, boxRef.current).actions);
        return;
      }
      if (current.step === "box") draft.boxSnapshot = boxRef.current;
      advance({ ...current, draft });
      return;
    }

    // "How much is delivery to Plano?", or just a ZIP / city.
    const est = estimateDelivery(trimmed);
    const bare = /^\d{5}$/.test(trimmed) || (est && est.label.toLowerCase() === q.replace(/[^\p{L}\p{N} ]/gu, "").replace(/ (tx|texas)$/, ""));
    if (est && !/cater/.test(q) && (bare || DELIVERY_WORDS.test(q))) {
      pushAi(
        `${estimateLine(est, locale)}\n\n${L(
          locale,
          "Chef confirms the final fee. If it doesn't work for you, propose another amount when you order or on WhatsApp. Pickup is free.",
          "El Chef confirma el precio final. Si no te cuadra, propón otra cantidad al ordenar o por WhatsApp. El pickup es gratis."
        )}`,
        [
          startAction(locale, "weekly_prep"),
          { label: COPY[locale].delivery.whatsapp, type: "link", href: whatsappHref(feeMessage({ place: trimmed, answer: null, offerCents: null }, locale)) },
        ]
      );
      return;
    }

    const intent = detectIntent(q);
    if (intent === "weekly_prep" || intent === "special_order" || intent === "catering") {
      const prefill: Partial<Draft> = {};
      const w = WINDOWS.find((win) => trimmed.includes(win) || trimmed.includes(windowLabel(win, "es")));
      if (w) prefill.window = w;
      if (w === PICKUP) prefill.address = "Pickup";
      if (w && intent === "special_order") prefill.preferredDate = windowLabel(w, locale);
      // Page buttons send "Special order: <what>" — use <what> as the request.
      const detail = trimmed.match(/^(special order|orden especial):\s*(.+)$/i)?.[2];
      if (intent === "special_order" && detail) prefill.details = detail;
      startIntake(intent, prefill);
      return;
    }
    const r = infoReply(intent, locale, q);
    pushAi(r.text, r.actions);
  }

  async function submitOrder() {
    const current = intakeRef.current;
    if (!current || submittingRef.current) return;
    submittingRef.current = true;
    const payload = buildPayload(current, locale, boxRef.current);
    const endpoint = current.path === "weekly_prep" ? "/api/checkout" : "/api/orders";
    setIsTyping(true);
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = (await res.json().catch(() => ({}))) as { url?: string | null; ref?: string; error?: string };
      setIsTyping(false);

      if (res.ok && json.url) {
        pushAi(L(locale, "Taking you to Square to pay securely…", "Te llevo a Square para pagar seguro…"), undefined, false);
        window.location.assign(json.url);
        return;
      }
      if (res.ok) {
        setIntakeSync(null);
        if (current.path === "weekly_prep") onSetBox({});
        pushAi(
          current.path === "weekly_prep"
            ? L(locale, "¡Listo! Your box is on the list. Chef will text you a payment link and confirm your Monday window.", "¡Listo! Tu caja está en la lista. El Chef te textea el enlace de pago y confirma tu ventana del lunes.")
            : L(locale, "¡Recibido! Chef will text you soon to confirm the details and price. ¡Gracias por confiar en nosotros!", "¡Recibido! El Chef te textea pronto para confirmar detalles y precio. ¡Gracias por confiar en nosotros!"),
          undefined,
          false
        );
        return;
      }
      const reset = json.error ? ERROR_STEP[json.error] : undefined;
      if (res.status === 400 && reset) {
        advance(
          { ...current, draft: reset(current.draft) },
          boxRef.current,
          L(locale, "One thing to fix first:", "Hay que arreglar algo primero:")
        );
        return;
      }
      throw new Error(json.error ?? `http_${res.status}`);
    } catch {
      setIsTyping(false);
      pushAi(
        L(
          locale,
          "One last step: send your order to the kitchen. Tap WhatsApp or text and press send. Chef confirms it and tells you how to pay.",
          "Un último paso: envía tu pedido a la cocina. Toca WhatsApp o texto y dale enviar. El Chef lo confirma y te dice cómo pagar."
        ),
        textKitchenActions(locale, payload),
        false
      );
    } finally {
      submittingRef.current = false;
    }
  }

  // Trigger pending prompt from outside CTAs
  useEffect(() => {
    if (open && pendingPrompt) {
      const current = intakeRef.current;
      if (CONFIRM_RE.test(pendingPrompt)) {
        // Checkout: the cart and window are already chosen, so go straight to the open questions.
        const prev = current?.path === "weekly_prep" ? current.draft : EMPTY_DRAFT;
        const w = WINDOWS.find((win) => pendingPrompt.includes(win) || pendingPrompt.includes(windowLabel(win, "es"))) ?? null;
        const address = w === PICKUP ? "Pickup" : prev.address === "Pickup" ? null : prev.address;
        pushUser(pendingPrompt);
        advance(
          { path: "weekly_prep", step: "box", draft: { ...prev, boxConfirmed: true, boxSnapshot: boxRef.current, window: w, address, ...(deliveryPlan.answer ? { feeAnswered: false, feeOfferCents: null } : {}) } },
          boxRef.current,
          L(locale, "Got it. A few quick questions and you're done.", "Perfecto. Unas preguntitas y terminamos.")
        );
        onConsumePendingPrompt();
        return;
      }
      const intent = detectIntent(pendingPrompt.toLowerCase());
      if (current && intent === current.path && intent !== "weekly_prep") {
        // Same path tapped again: keep the answers so far, re-ask the open question.
        pushUser(pendingPrompt);
        advance(current);
      } else {
        // A page button is never the answer to the open question, so leave that intake first.
        setIntakeSync(null);
        sendUserMessage(pendingPrompt);
      }
      onConsumePendingPrompt();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, pendingPrompt]);

  // The cart changed on the page after it was confirmed here: show the new one before going on.
  useEffect(() => {
    const current = intakeRef.current;
    if (!open || pendingPrompt || !current || current.path !== "weekly_prep" || !current.draft.boxConfirmed) return;
    const old = current.draft.boxSnapshot ?? {};
    const ids = new Set([...Object.keys(old), ...Object.keys(boxItems)]);
    if ([...ids].every((id) => (old[id] ?? 0) === (boxItems[id] ?? 0))) return;
    advance({ ...current, draft: { ...current.draft, boxConfirmed: false, boxSnapshot: null } }, boxItems);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, boxItems, pendingPrompt]);

  function handleActionClick(action: ChatAction) {
    const current = intakeRef.current;
    switch (action.type) {
      case "follow-up":
      case "answer":
        if (action.prompt) sendUserMessage(action.prompt);
        return;
      case "start":
        if (action.path) {
          pushUser(action.label);
          startIntake(action.path);
        }
        return;
      case "restart": {
        pushUser(action.label);
        setIntakeSync(null);
        const r = infoReply(null, locale);
        pushAi(r.text, r.actions);
        return;
      }
      case "submit":
        pushUser(action.label);
        void submitOrder();
        return;
      case "fill-box": {
        const filled = fillCart(boxRef.current, action.tierSize ?? 5);
        onSetBox(filled);
        boxRef.current = filled;
        pushUser(action.label);
        if (current) {
          advance(
            { ...current, draft: { ...current.draft, boxConfirmed: true, boxSnapshot: filled } },
            filled,
            L(locale, `Done — your order, ${builderQuote(filled, locale).total}:\n${boxLines(filled, locale)}`, `Listo — tu pedido, ${builderQuote(filled, locale).total}:\n${boxLines(filled, locale)}`)
          );
        }
        return;
      }
      case "empty-cart":
        onSetBox({});
        boxRef.current = {};
        pushUser(action.label);
        if (current) advance({ ...current, draft: { ...current.draft, boxConfirmed: false, boxSnapshot: null } }, {});
        return;
      case "pick-myself":
        onOpenChange(false);
        window.setTimeout(() => document.getElementById("menu")?.scrollIntoView({ behavior: "smooth" }), 250);
        pushAi(
          L(locale, "Go ahead and pick your plates — when you come back, tap “Looks good” and we'll keep going.", "Dale, escoge tus platos — cuando regreses, toca “Así está perfecto” y seguimos."),
          [{ label: L(locale, "Looks good", "Así está perfecto"), type: "answer", prompt: L(locale, "Looks good", "Sí, perfecto") }],
          false
        );
        return;
      case "link":
        return;
    }
  }

  return (
    <>
      {/* Floating Spring Launcher Button */}
      <m.button
        type="button"
        onClick={() => onOpenChange(true)}
        whileHover={prefersReduced ? undefined : { scale: 1.05 }}
        whileTap={prefersReduced ? undefined : { scale: 0.95 }}
        aria-label={t.title}
        className="fixed bottom-4 right-4 z-40 inline-flex items-center gap-2 rounded-full border border-accent/50 bg-ground px-4 py-3 text-sm font-bold text-paper shadow-[0_18px_40px_color-mix(in_srgb,var(--color-ink)_45%,transparent)] transition hover:border-brand sm:bottom-5 sm:right-5"
      >
        <span className="relative flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-brand to-brand-dark text-ink">
          <ChefHat className="h-4 w-4" />
          <span className="absolute -right-0.5 -top-0.5 flex h-2.5 w-2.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-75 motion-reduce:animate-none" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-paper" />
          </span>
        </span>
        <span className="hidden flex-col items-start leading-tight sm:flex">
          <span className="text-xs font-bold">{t.triggerLabel}</span>{" "}
          <span className="font-mono text-[10px] text-accent">EN | ES</span>
        </span>
      </m.button>

      {/* Spring-Animated Drawer Overlay + Panel */}
      <AnimatePresence>
        {open && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={t.title}
            className="fixed inset-0 z-50 flex items-end justify-end sm:items-stretch"
          >
            {/* Backdrop */}
            <m.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: prefersReduced ? 0 : 0.22 }}
              onClick={() => onOpenChange(false)}
              className="absolute inset-0 bg-ink/65 backdrop-blur-sm"
            />

            {/* Drawer Surface */}
            <m.div
              initial={
                prefersReduced
                  ? { opacity: 0 }
                  : { x: "100%", opacity: 0.85 }
              }
              animate={{ x: 0, opacity: 1 }}
              exit={
                prefersReduced
                  ? { opacity: 0 }
                  : { x: "100%", opacity: 0.85 }
              }
              transition={{
                type: "spring",
                stiffness: 340,
                damping: 32,
                mass: 0.85,
              }}
              className="relative z-10 flex h-[86dvh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl border-l border-paper/15 bg-paper text-ink shadow-[0_24px_80px_rgba(0,0,0,0.5)] sm:h-full sm:rounded-none sm:rounded-l-3xl"
            >
              {/* Header */}
              <div className="flex items-center justify-between gap-3 bg-ground px-5 py-4 text-paper">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-brand to-brand-dark text-ink shadow-md">
                    <Sparkles className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="truncate font-serif text-base font-semibold leading-tight">
                      {t.title}
                    </h2>{" "}
                    <p className="truncate text-[11px] text-accent">
                      {t.subtitle}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {/* Inline EN | ES Switch */}
                  <div
                    role="group"
                    aria-label="Chat language"
                    className="inline-flex items-center rounded-full border border-paper/20 bg-ground-soft p-0.5 text-[11px] font-bold"
                  >
                    <button
                      type="button"
                      onClick={() => onLocaleChange("en")}
                      className={`rounded-full px-2 py-1 transition ${
                        locale === "en"
                          ? "bg-brand text-ink"
                          : "text-paper/75 hover:text-paper"
                      }`}
                    >
                      EN
                    </button>{" "}
                    <button
                      type="button"
                      onClick={() => onLocaleChange("es")}
                      className={`rounded-full px-2 py-1 transition ${
                        locale === "es"
                          ? "bg-brand text-ink"
                          : "text-paper/75 hover:text-paper"
                      }`}
                    >
                      ES
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenChange(false)}
                    aria-label="Close Ordering Assistant"
                    className="rounded-xl p-1.5 text-paper/75 transition hover:bg-paper/10 hover:text-paper"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
              </div>

              {/* Message Feed */}
              <div className="flex-1 space-y-3.5 overflow-y-auto px-4 py-5">
                {messages.map((msg) => (
                  <m.div
                    key={msg.id}
                    initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: prefersReduced ? 0 : 0.24 }}
                    className={`flex flex-col ${
                      msg.sender === "user" ? "items-end" : "items-start"
                    }`}
                  >
                    <div
                      className={`max-w-[90%] whitespace-pre-line rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-sm ${
                        msg.sender === "user"
                          ? "rounded-br-sm bg-ground text-paper"
                          : "rounded-bl-sm border border-ink/10 bg-surface text-ink"
                      }`}
                    >
                      {msg.text}
                    </div>

                    {msg.actions && msg.actions.length > 0 && (
                      <div className="mt-2 flex max-w-[92%] flex-wrap gap-1.5">
                        {msg.actions.map((action) =>
                          action.type === "link" && action.href ? (
                            <a
                              key={action.label}
                              href={action.href}
                              target={action.href.startsWith("http") ? "_blank" : undefined}
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 rounded-full border border-ink/20 bg-paper px-3 py-1.5 text-xs font-bold text-ink transition hover:border-ground hover:text-ground"
                            >
                              <MessageCircle className="h-3.5 w-3.5" />
                              {action.label}
                            </a>
                          ) : (
                            <button
                              key={action.label}
                              type="button"
                              onClick={() => handleActionClick(action)}
                              className="inline-flex items-center gap-1 rounded-full border border-ground/40 bg-brand/25 px-3 py-1.5 text-xs font-bold text-ground transition hover:bg-brand hover:text-ink"
                            >
                              <Plus className="h-3.5 w-3.5" />
                              {action.label}
                            </button>
                          )
                        )}
                      </div>
                    )}
                  </m.div>
                ))}

                {/* Animated Spring Typing Indicator */}
                {isTyping && (
                  <m.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    aria-label={
                      locale === "es"
                        ? "Asistente escribiendo"
                        : "Assistant is typing"
                    }
                    className="inline-flex items-center gap-1.5 rounded-2xl rounded-bl-sm border border-ink/10 bg-surface px-4 py-3 shadow-sm"
                  >
                    {[0, 1, 2].map((dot) => (
                      <m.span
                        key={dot}
                        animate={
                          prefersReduced
                            ? { opacity: 0.7 }
                            : { y: [0, -5, 0], opacity: [0.45, 1, 0.45] }
                        }
                        transition={{
                          repeat: Infinity,
                          duration: 0.75,
                          delay: dot * 0.14,
                          ease: "easeInOut",
                        }}
                        className="h-2 w-2 rounded-full bg-ground"
                      />
                    ))}
                  </m.div>
                )}
                <div ref={scrollEndRef} />
              </div>

              {/* Tap-to-Pick Bilingual Chips */}
              <div className="border-t border-ink/10 bg-paper-deep/75 px-4 py-3">
                <div className="mb-2 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.15em] text-ink/60">
                  <Globe className="h-3 w-3 text-ground" />
                  {locale === "es" ? "Opciones rápidas" : "Quick order paths"}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {t.chips.map((chip) => (
                    <button
                      key={chip.label}
                      type="button"
                      onClick={() => {
                        if (
                          chip.intent === "weekly_prep" ||
                          chip.intent === "special_order" ||
                          chip.intent === "catering"
                        ) {
                          pushUser(chip.label);
                          setIntakeSync(null);
                          startIntake(chip.intent);
                        } else {
                          sendUserMessage(chip.label);
                        }
                      }}
                      className="rounded-full border border-ink/15 bg-paper px-3 py-1.5 text-xs font-semibold text-ink transition hover:border-ground hover:bg-brand hover:text-ink active:scale-[0.97]"
                    >
                      {chip.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Composer */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendUserMessage(input);
                }}
                className="flex items-center gap-2 border-t border-ink/10 bg-surface p-3"
              >
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={t.placeholder}
                  className="flex-1 rounded-xl border border-ink/15 bg-paper px-3.5 py-2.5 text-sm text-ink placeholder:text-ink/70 focus:border-ground focus:outline-none"
                />
                <button
                  type="submit"
                  aria-label={t.send}
                  disabled={!input.trim()}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand text-ink shadow-sm transition hover:bg-brand-dark disabled:opacity-40"
                >
                  <SendHorizontal className="h-4 w-4" />
                </button>
              </form>
            </m.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
