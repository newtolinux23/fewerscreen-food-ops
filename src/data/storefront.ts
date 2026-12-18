import { boxSavings, nextBox, quotePlates } from "@/lib/pricing";
import { TENANT, cateringPriceLabel, formatCents, tierPriceCents } from "@/lib/tenant";

export type Locale = "en" | "es";

/** What a quick-reply chip in the chat does. Order paths start a guided intake. */
export type ChatIntent =
  | "weekly_prep"
  | "special_order"
  | "catering"
  | "soups"
  | "delivery";

const pricePerMeal = (size: number) =>
  (tierPriceCents(size) ?? 0) / 100;

const PHOTO_IDS = new Set((process.env.DISH_PHOTOS ?? "").split(","));

/**
 * The one photo path for a dish: public/images/menu/<dish-id>.jpg
 * Undefined until that file exists, so the card keeps "Photo coming soon".
 */
export function dishPhoto(id: string): string | undefined {
  return PHOTO_IDS.has(id) ? `/images/menu/${id}.jpg` : undefined;
}

/** Price breaks shown as shortcuts. Customers can order any number of plates. */
export type BoxTierSize = 5 | 10;

export const CUSTOM_COMBO_SIZE = TENANT.customCombo.size;

export type PlateTag = "boricua-classic" | "al-horno" | "pasta-favorite" | "chef-pick";

export interface MenuPlate {
  id: string;
  slotColor: string;
  tags: PlateTag[];
  en: { name: string; subtitle: string; description: string; badge: string };
  es: { name: string; subtitle: string; description: string; badge: string };
}

export interface BoxTier {
  size: BoxTierSize;
  pricePerMeal: number;
  /** 10: vs. a 5 box + 5 extra plates. 5: vs. the lowest single-plate price, so it is a minimum. */
  savingsCents: number;
  savingsPct: number;
  popular?: boolean;
  en: { label: string; tagline: string; perk: string };
  es: { label: string; tagline: string; perk: string };
}

export const BRAND_CONTACT = {
  name: TENANT.name,
  domain: TENANT.domains.storefront[0],
  email: TENANT.contact.email,
  phone: TENANT.contact.phone,
  phoneHref: `tel:${TENANT.contact.phoneE164}`,
  instagram: TENANT.contact.instagram,
  instagramHref: TENANT.contact.instagramUrl,
  location: TENANT.contact.serviceArea,
} as const;

/** WhatsApp deep link to the kitchen with a prefilled message. */
export function whatsappHref(text: string): string {
  const digits = TENANT.contact.phoneE164.replace(/\D/g, "");
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

/** Plain WhatsApp link, no prefilled message. */
export const WHATSAPP_URL = `https://wa.me/${TENANT.contact.phoneE164.replace(/\D/g, "")}`;

/** Localized label for a delivery window value from tenant config. */
export function windowLabel(w: string, locale: Locale): string {
  return locale === "es" ? (TENANT.ordering.deliveryWindowsEs[w] ?? w) : w;
}

const SAVE5 = boxSavings({ lowest: 5 })!;
const SAVE10 = boxSavings({ lowest: 10 })!;
const EXTRA = formatCents(TENANT.extraPlateSurchargeCents);
const EXTRA5 = formatCents(quotePlates({ lowest: 6 })!.extraEachCents);
const EXTRA10 = formatCents(quotePlates({ lowest: 11 })!.extraEachCents);

export const BOX_TIERS: BoxTier[] = [
  {
    size: 5,
    pricePerMeal: pricePerMeal(5),
    savingsCents: SAVE5.cents,
    savingsPct: SAVE5.pct,
    en: {
      label: "5-Meal Box",
      tagline: "Weekday Essentials",
      perk: `Save at least ${formatCents(SAVE5.cents)} (${SAVE5.pct}%) vs. 5 single plates`,
    },
    es: {
      label: "Caja de 5",
      tagline: "Esenciales de la Semana",
      perk: `Ahorra al menos ${formatCents(SAVE5.cents)} (${SAVE5.pct}%) vs. 5 platos sueltos`,
    },
  },
  {
    size: 10,
    pricePerMeal: pricePerMeal(10),
    savingsCents: SAVE10.cents,
    savingsPct: SAVE10.pct,
    popular: true,
    en: {
      label: "10-Meal Box",
      tagline: "Most Popular · Couples & Pros",
      perk: `Save ${formatCents(SAVE10.cents)} (${SAVE10.pct}%) vs. a 5 box + 5 extra plates`,
    },
    es: {
      label: "Caja de 10",
      tagline: "Más Popular · Parejas y Pro",
      perk: `Ahorra ${formatCents(SAVE10.cents)} (${SAVE10.pct}%) vs. una caja de 5 + 5 platos extra`,
    },
  },
];

/** The box offer for this cart: what is saved, or what it takes to get there. Null when the cart is empty. */
export function boxDeal(items: Record<string, number>, locale: Locale): { text: string; fillTo: number | null } | null {
  const es = locale === "es";
  const next = nextBox(items);
  if (next) {
    const q = quotePlates(items)!;
    // Far from the next ten: explain the extra price instead of pushing a much bigger order.
    if (q.count > 10 && next.add > 5) {
      const extra = formatCents(q.extraEachCents);
      const inBox = formatCents(pricePerMeal(10) * 100);
      return {
        fillTo: null,
        text: es
          ? `Platos extra a ${extra} c/u. Con ${next.size} platos, todos bajan a ${inBox}.`
          : `Extra plates are ${extra} each. At ${next.size} plates, every plate is ${inBox}.`,
      };
    }
    const more = `${next.add <= 3 ? (es ? "solo " : "just ") : ""}${formatCents(next.cents)}`;
    return {
      fillTo: next.size,
      text: es
        ? `Agrega ${next.add} más por ${more} y llévate la oferta de ${next.size}.`
        : `Add ${next.add} more for ${more} and get the ${next.size}-meal offer.`,
    };
  }
  const saved = boxSavings(items);
  if (!saved || saved.cents <= 0) return null;
  const count = cartCount(items);
  const vs =
    count === 5
      ? es ? "platos sueltos" : "single plates"
      : count === 10
        ? es ? "una caja de 5 + 5 extras" : "a 5 box + 5 extras"
        : es ? "cajas de 5 con extras" : "5 boxes with extras";
  return {
    fillTo: null,
    text: es
      ? `Ahorras ${formatCents(saved.cents)} (${saved.pct}%) vs. ${vs}.`
      : `You save ${formatCents(saved.cents)} (${saved.pct}%) vs. ${vs}.`,
  };
}

/** What the cart shows for the plates picked so far. Rules live in quotePlates(). */
export function builderQuote(items: Record<string, number>, locale: Locale) {
  const es = locale === "es";
  const q = quotePlates(items);
  if (!q) return { count: 0, total: formatCents(0), perPlate: null, note: es ? "Tu carrito está vacío" : "Your cart is empty" };
  let note: string;
  if (q.kind === "box") {
    if (q.extraPlates) {
      const size = q.count - q.extraPlates;
      note = es
        ? `Caja de ${size} + ${q.extraPlates} extra × ${formatCents(q.extraEachCents)}`
        : `${size} box + ${q.extraPlates} extra × ${formatCents(q.extraEachCents)}`;
    } else {
      note = `${q.count} × ${formatCents(q.baseCents / q.count)}`;
    }
    if (q.discountCents && !q.extraPlates) note += ` − ${formatCents(q.discountCents)} ${es ? "de descuento" : "discount"}`;
    note += es ? " · + impuestos y delivery" : " · + tax & delivery";
  } else {
    const label = {
      singles: es ? "Precio individual de cada plato" : "Each plate at its own price",
      combo3: es ? "Combo de 3 platos" : "3-plate combo",
      combo3plus1: es ? "Combo de 3 + 1 plato" : "3-plate combo + 1 plate",
    }[q.kind];
    note = `${label} · ${es ? "+ impuestos" : "+ tax"}`;
  }
  // Average per plate once the cart is at box prices.
  const perPlate = q.kind === "box" ? formatCents(q.subtotalCents / q.count) : null;
  return { count: q.count, total: formatCents(q.subtotalCents), perPlate, note };
}

/** Top the cart up to `size` plates, keeping every pick and favoring dishes with the fewest. */
export function fillCart(items: Record<string, number>, size: number): Record<string, number> {
  const next = { ...items };
  let remaining = size - cartCount(next);
  while (remaining > 0) {
    const plate = [...WEEKLY_MENU].sort((a, b) => (next[a.id] ?? 0) - (next[b.id] ?? 0))[0];
    next[plate.id] = (next[plate.id] ?? 0) + 1;
    remaining -= 1;
  }
  return next;
}

export function cartCount(items: Record<string, number>): number {
  return Object.values(items).reduce((a, b) => a + b, 0);
}

export function platesLabel(n: number, locale: Locale): string {
  return `${n} ${locale === "es" ? (n === 1 ? "plato" : "platos") : n === 1 ? "plate" : "plates"}`;
}

const slot = (n: number) => `var(--color-plate-${(n % 5) + 1})`;

export const WEEKLY_MENU: MenuPlate[] = [
  {
    id: "pechuga-rellena",
    tags: ["boricua-classic", "chef-pick"],
    en: {
      name: "Pechuga Rellena",
      subtitle: "Arroz Mamposteao & Sweet Plantains",
      description:
        "Homemade stuffed chicken breast seasoned with our family sofrito, served with arroz mamposteao and sweet fried plantains (amarillos).",
      badge: "Boricua Favorite",
    },
    es: {
      name: "Pechuga Rellena",
      subtitle: "Arroz Mamposteao y Amarillos",
      description:
        "Pechuga rellena hecha en casa sazonada con nuestro sofrito familiar, con arroz mamposteao y amarillos.",
      badge: "Favorito Boricua",
    },
  },
  {
    id: "costillas-al-horno",
    tags: ["boricua-classic", "al-horno"],
    en: {
      name: "Costillas al Horno",
      subtitle: "With Traditional Arroz con Gandules",
      description: "Ribs seasoned Boricua-style and baked low and slow in the oven until tender.",
      badge: "Al Horno",
    },
    es: {
      name: "Costillas al Horno",
      subtitle: "Con Arroz con Gandules Tradicional",
      description: "Costillas sazonadas al estilo boricua y horneadas despacito hasta que queden tiernas.",
      badge: "Al Horno",
    },
  },
  {
    id: "chuleta-al-horno",
    tags: ["boricua-classic", "al-horno"],
    en: {
      name: "Chuleta al Horno",
      subtitle: "Rice with Sausage or Steamed Vegetables",
      description: "Pork chops marinated in adobo and sofrito, baked in the oven the way we make them at home.",
      badge: "Al Horno",
    },
    es: {
      name: "Chuleta al Horno",
      subtitle: "Arroz con Salchicha o Vegetales al Vapor",
      description: "Chuletas marinadas en adobo y sofrito, horneadas como las hacemos en casa.",
      badge: "Al Horno",
    },
  },
  {
    id: "penne-carne-molida",
    tags: ["pasta-favorite"],
    en: {
      name: "Penne en Salsa Roja",
      subtitle: "Complete Plate with Cheddar",
      description: "Penne pasta in our red sauce with seasoned carne molida.",
      badge: "Family Comfort",
    },
    es: {
      name: "Pasta Penne en Salsa Roja",
      subtitle: "Plato Completo con Queso Cheddar",
      description: "Pasta penne en nuestra salsa roja con carne molida sazonada.",
      badge: "Sabor de Hogar",
    },
  },
  {
    id: "pollo-al-ajillo",
    tags: ["boricua-classic"],
    en: {
      name: "Pollo al Ajillo",
      subtitle: "White Rice & Stewed Beans",
      description: "Chicken cooked in a garlicky ajillo sauce.",
      badge: "Garlic Lovers",
    },
    es: {
      name: "Pollo al Ajillo",
      subtitle: "Arroz Blanco y Habichuelas Guisadas",
      description: "Pollo cocinado en una salsa al ajillo bien sabrosa.",
      badge: "Pa' los del Ajo",
    },
  },
  {
    id: "pastelon-amarillos",
    tags: ["boricua-classic", "al-horno"],
    en: {
      name: "Pastelón de Amarillos",
      subtitle: "White Rice, Salad or Bacon & Onion Rice",
      description: "Layers of sweet plantains and seasoned ground beef, baked Puerto Rican style.",
      badge: "Boricua Classic",
    },
    es: {
      name: "Pastelón de Amarillos",
      subtitle: "Arroz Blanco, Ensalada o Arroz Especial",
      description: "Capas de amarillos y carne molida sazonada, horneado al estilo puertorriqueño.",
      badge: "Clásico Boricua",
    },
  },
  {
    id: "pechuga-salsa-blanca",
    tags: ["chef-pick"],
    en: {
      name: "Pechuga en Salsa Blanca",
      subtitle: "Rice with Crispy Bacon & Caramelized Onion",
      description: "Tender chicken breast in a rich, creamy white sauce, with rice cooked with bacon and onions.",
      badge: "Creamy & Hearty",
    },
    es: {
      name: "Pechuga en Salsa Blanca",
      subtitle: "Arroz con Bacon y Cebolla Caramelizada",
      description: "Pechuga tierna en una salsa blanca rica y cremosa, con arroz cocinado con bacon y cebolla.",
      badge: "Cremosa",
    },
  },
  {
    id: "masitas-de-cerdo",
    tags: ["boricua-classic"],
    en: {
      name: "Masitas de Cerdo",
      subtitle: "Congrí Rice & Steamed Vegetables",
      description: "Pork chunks marinated in adobo and cooked until golden.",
      badge: "Classic Criollo",
    },
    es: {
      name: "Masitas de Cerdo",
      subtitle: "Arroz Congrí y Vegetales al Vapor",
      description: "Masitas de cerdo marinadas en adobo y doraditas.",
      badge: "Clásico Criollo",
    },
  },
  {
    id: "salmon-al-horno",
    tags: ["al-horno"],
    en: {
      name: "Salmón al Horno",
      subtitle: "Mashed Potatoes & Vegetables or Cilantro Rice",
      description: "Salmon seasoned and baked in the oven.",
      badge: "Al Horno",
    },
    es: {
      name: "Salmón al Horno",
      subtitle: "Papa Majada y Vegetales o Arroz al Cilantro",
      description: "Salmón sazonado y horneado.",
      badge: "Al Horno",
    },
  },
  {
    id: "pernil-al-horno",
    tags: ["boricua-classic", "al-horno"],
    en: {
      name: "Pernil al Horno",
      subtitle: "Arroz con Gandules & Macaroni Salad",
      description: "Pork shoulder marinated in garlic and adobo, slow-roasted in the oven.",
      badge: "Boricua Favorite",
    },
    es: {
      name: "Pernil al Horno",
      subtitle: "Arroz con Gandules y Ensalada de Coditos",
      description: "Pernil marinado con ajo y adobo, asado lentamente al horno.",
      badge: "Favorito Boricua",
    },
  },
  {
    id: "lasana-puertorriquena",
    tags: ["pasta-favorite", "al-horno"],
    en: {
      name: "Lasaña Puertorriqueña",
      subtitle: "White Rice, Steamed Vegetables or Salad",
      description: "Lasagna layered and baked Puerto Rican style.",
      badge: "Family Comfort",
    },
    es: {
      name: "Lasaña Puertorriqueña",
      subtitle: "Arroz Blanco, Vegetales al Vapor o Ensalada",
      description: "Lasaña en capas, horneada al estilo puertorriqueño.",
      badge: "Sabor de Hogar",
    },
  },
].map((p, i) => ({ ...p, slotColor: slot(i) })) as MenuPlate[];

const addOnPrice = (id: string) =>
  (TENANT.addOns.find((a) => a.id === id)?.priceCents ?? 0) / 100;

/** Add-ons and breakfasts: arranged through chat/WhatsApp, not the fixed-price box checkout. */
export const EXTRAS: {
  id: string;
  price: number | null;
  seasonal: boolean;
  /** Special order only: no price and no add button, just the WhatsApp link. */
  specialOrder?: boolean;
  en: { name: string; detail: string; unit: string };
  es: { name: string; detail: string; unit: string };
}[] = [
  {
    id: "breakfasts",
    price: TENANT.individualPricing.breakfastCents / 100,
    seasonal: false,
    en: {
      name: "Weekly Breakfasts",
      detail: "Veggie & bacon tortilla, omelet, scrambled eggs with ham/sausage & cheese, hard-boiled eggs. Add on or combine with lunches.",
      unit: "/portion",
    },
    es: {
      name: "Desayunos Semanales",
      detail: "Tortilla con vegetales y bacon, omelet, revoltillo con jamón/salchicha y queso, huevos hervidos. Agrégalos o combínalos con almuerzos.",
      unit: "/porción",
    },
  },
  {
    id: "coquito",
    price: addOnPrice("coquito"),
    seasonal: true,
    en: { name: "Coquito", detail: "Homemade Puerto Rican coquito.", unit: "/bottle" },
    es: { name: "Coquito", detail: "Coquito puertorriqueño hecho en casa.", unit: "/botella" },
  },
  {
    id: "volcan-mofongo",
    price: null,
    seasonal: false,
    specialOrder: true,
    en: { name: "Volcán Mofongo", detail: "Beef, chicken or seafood in salsa criolla. Off the regular menu.", unit: "" },
    es: { name: "Volcán Mofongo", detail: "De res, pollo o mariscos en salsa criolla. Fuera del menú regular.", unit: "" },
  },
];

/** Full dish catalog with individual prices (official price list). Prices live in tenant config. */
export interface CatalogDish {
  id: string;
  /** Dish name as Chef writes it (Spanish, used in both languages). */
  name: string;
  en: { gloss: string; sides: string };
  es: { sides: string };
}

export const FULL_MENU: CatalogDish[] = [
  { id: "camarones", name: "Camarones a la Criolla / al Ajillo", en: { gloss: "Shrimp Criollo or Garlic Shrimp", sides: "Over spinach, asparagus & white rice" }, es: { sides: "Sobre espinacas, espárragos y arroz blanco" } },
  { id: "bistec-encebollado", name: "Bistec Encebollado", en: { gloss: "Steak & Onions", sides: "White rice & stewed beans" }, es: { sides: "Arroz blanco y habichuelas guisadas" } },
  { id: "costillas-al-horno", name: "Costillas al Horno (BBQ Ribs)", en: { gloss: "Oven-Baked BBQ Ribs", sides: "Traditional arroz con gandules" }, es: { sides: "Arroz con gandules tradicional" } },
  { id: "pastelon-amarillos", name: "Pastelón Tradicional de Amarillos", en: { gloss: "Sweet Plantain Pastelón", sides: "White rice, green salad, or special rice with bacon & caramelized onion" }, es: { sides: "Arroz blanco, ensalada verde o arroz especial con bacon y cebolla caramelizada" } },
  { id: "pechuga-milanesa", name: "Pechuga Empanada a la Milanesa", en: { gloss: "Breaded Chicken Milanesa", sides: "White rice & sweet plantains, or vegetables/salad" }, es: { sides: "Arroz blanco y amarillos, o vegetales/ensalada" } },
  { id: "salmon-al-horno", name: "Salmón al Horno / a la Plancha", en: { gloss: "Baked or Grilled Salmon", sides: "Mashed potatoes & steamed vegetables, or cilantro rice & vegetables" }, es: { sides: "Papa majada y vegetales al vapor, o arroz al cilantro y vegetales" } },
  { id: "alitas-de-pollo", name: "Alitas de Pollo", en: { gloss: "Chicken Wings", sides: "Mac & cheese or mashed potatoes" }, es: { sides: "Mac & cheese o puré de papas" } },
  { id: "ensalada-cesar", name: "Ensalada César con Pollo a la Plancha", en: { gloss: "Grilled Chicken Caesar Salad", sides: "Romaine, parmesan, croutons, dressing on the side" }, es: { sides: "Lechuga romana, queso parmesano, crutones y aderezo aparte" } },
  { id: "fricase-de-pollo", name: "Fricassé de Pollo", en: { gloss: "Chicken Fricassée", sides: "White rice" }, es: { sides: "Arroz blanco" } },
  { id: "lasana-puertorriquena", name: "Lasaña Puertorriqueña de Carne", en: { gloss: "Puerto Rican Beef Lasagna", sides: "White rice, steamed vegetables or salad" }, es: { sides: "Arroz blanco, vegetales al vapor o ensalada" } },
  { id: "pastelon-de-papa", name: "Pastelón de Papa", en: { gloss: "Potato Pastelón", sides: "Green salad or vegetables" }, es: { sides: "Ensalada verde o vegetales" } },
  { id: "pechuga-salsa-blanca", name: "Pechuga en Salsa Blanca Cremosa", en: { gloss: "Chicken Breast in Creamy White Sauce", sides: "Special rice with crispy bacon & caramelized onion" }, es: { sides: "Arroz especial con bacon crujiente y cebolla caramelizada" } },
  { id: "pechuga-rellena", name: "Pechuga Rellena", en: { gloss: "Stuffed Chicken Breast", sides: "Arroz mamposteao & sweet plantains" }, es: { sides: "Arroz mamposteao y amarillos" } },
  { id: "ropa-vieja", name: "Ropa Vieja", en: { gloss: "Shredded Beef", sides: "Congrí rice & steamed vegetables, or white rice" }, es: { sides: "Arroz congrí y vegetales al vapor, o arroz blanco" } },
  { id: "penne-carne-molida", name: "Pasta Penne en Salsa Roja con Carne Molida", en: { gloss: "Penne in Red Sauce with Ground Beef", sides: "Complete plate with cheddar cheese" }, es: { sides: "Plato completo con queso cheddar" } },
  { id: "canoa-de-platano", name: "Canoa de Plátano Maduro Rellena", en: { gloss: "Stuffed Sweet Plantain Boat", sides: "Ground beef, mozzarella & arroz mamposteao with beans" }, es: { sides: "Carne molida, queso mozzarella y arroz mamposteao con habichuelas" } },
  { id: "chicharron-de-pollo", name: "Chicharrón de Pollo", en: { gloss: "Puerto Rican Fried Chicken Bites", sides: "Rice with sausage" }, es: { sides: "Arroz con salchicha" } },
  { id: "corned-beef", name: "Corned Beef", en: { gloss: "Corned Beef", sides: "Corn, potatoes & white rice" }, es: { sides: "Maíz, papas y arroz blanco" } },
  { id: "masitas-de-cerdo", name: "Masitas de Cerdo al Caldero", en: { gloss: "Pot-Fried Pork Bites", sides: "Congrí rice & steamed vegetables" }, es: { sides: "Arroz congrí y vegetales al vapor" } },
  { id: "pechuga-a-la-plancha", name: "Pechuga a la Parrilla / a la Plancha", en: { gloss: "Grilled Chicken Breast", sides: "Mamposteao or cilantro rice & sweet plantains, or roasted sweet potato & Brussels sprouts" }, es: { sides: "Arroz mamposteao/cilantro y amarillos, o batata asada y coles de Bruselas" } },
  { id: "pechuga-salsa-setas", name: "Pechuga de Pollo en Salsa de Setas", en: { gloss: "Chicken Breast in Mushroom Sauce", sides: "Congrí rice" }, es: { sides: "Arroz congrí" } },
  { id: "pernil-al-horno", name: "Pernil al Horno / Asado", en: { gloss: "Roast Pork Shoulder", sides: "Arroz con gandules & macaroni salad, or vegetables/sweet potato" }, es: { sides: "Arroz con gandules y ensalada de coditos, o vegetales/batata" } },
  { id: "pimiento-relleno", name: "Pimiento Relleno al Horno", en: { gloss: "Baked Stuffed Pepper", sides: "Cilantro rice, white rice or vegetable rice" }, es: { sides: "Arroz con cilantro, arroz blanco o arroz con vegetales" } },
  { id: "pollo-al-ajillo", name: "Pollo al Ajillo (Garlic Chicken)", en: { gloss: "Garlic Chicken", sides: "Traditional white rice & stewed beans" }, es: { sides: "Arroz blanco tradicional y habichuelas guisadas" } },
  { id: "tiritas-de-pechuga", name: "Tiritas de Pechuga con Vegetales Salteados", en: { gloss: "Chicken Strips with Sautéed Vegetables", sides: "White rice & stewed beans" }, es: { sides: "Arroz blanco y habichuelas guisadas" } },
  { id: "chuleta-al-horno", name: "Chuleta al Horno / Frita", en: { gloss: "Baked or Fried Pork Chop", sides: "Rice with sausage or steamed vegetables" }, es: { sides: "Arroz con salchicha o vegetales al vapor" } },
  { id: "spanish-spaghetti", name: "Spanish Spaghetti", en: { gloss: "Spanish Spaghetti", sides: "Homemade meatballs & green salad" }, es: { sides: "Albóndigas caseras y ensalada verde" } },
  { id: "carne-frita", name: "Carne Frita", en: { gloss: "Fried Pork Chunks", sides: "Rice, stewed beans & vegetables" }, es: { sides: "Arroz, habichuelas guisadas y vegetales" } },
  { id: "pasta-alfredo", name: "Pasta Penne Cremosa con Pollo (Alfredo)", en: { gloss: "Creamy Chicken Penne Alfredo", sides: "Complete plate" }, es: { sides: "Plato completo" } },
  { id: "pollo-asado", name: "Pollo Asado", en: { gloss: "Roast Chicken", sides: "Vegetable rice" }, es: { sides: "Arroz con vegetales" } },
];

/** Individual pricing rules (dollars). 1–2 plates at plate price; 3-plate combo; 4 = combo + 1 plate. */
export const INDIVIDUAL_PRICING = {
  minPlate: TENANT.individualPricing.minPlateCents / 100,
  combo3: TENANT.individualPricing.combo3Cents / 100,
};

export function platePrice(id: string): number | null {
  const c = TENANT.individualPricing.plates[id];
  return c === undefined ? null : c / 100;
}

const cateringPrice = (id: string, locale: Locale) => {
  const p = TENANT.catering.packages.find((x) => x.id === id);
  return p ? cateringPriceLabel(p, locale) : "";
};

export const COPY = {
  en: {
    brand: "The Chef By The Cooper",
    brandSub: "Authentic Puerto Rican Meal Prep & Catering · Arlington, TX & DFW",
    nav: {
      menu: "Weekly Menu",
      prices: "Full Menu & Prices",
      howItWorks: "How It Works",
      catering: "Catering",
      reviews: "Reviews",
      orderNow: "Build Your Box",
    },
    hero: {
      eyebrow: "Arlington, TX & DFW · Order Cutoff Friday 8:00 PM",
      headlineTop: "Authentic Puerto Rican Meal Prep,",
      headlineAccent: "Delivered Fresh.",
      signature: "The Real Boricua Experience",
      slogan: "— Delivered to Your Door.",
      subhead:
        "Boricua plates from our weekly rotation, cooked from scratch with our own sofrito. Order by Friday 8 PM, we cook all weekend, and it's at your door Monday (Tuesday for East DFW) — or pick it up free. No contracts, no subscriptions — just food that tastes like home.",
      primaryCta: "Build My Weekly Box",
      secondaryCta: "Order by Chat",
      trustBadges: [
        "No Contracts, No Subscriptions",
        "Homemade Boricua Flavor",
        "Monday 3-Hour Delivery Windows",
      ],
      cutoffLabel: "Friday 8:00 PM Order Cutoff",
      slotsNote: "We only cook what we can deliver fresh.",
      cutoffNote: "Special orders or mid-week deliveries? Coordinate them directly with Chef on WhatsApp at (787) 639-5503.",
    },
    boxPreview: {
      title: "Your Interactive Meal Box",
      subtitle: "Pick any number of plates. Best prices at 5 and 10. No contracts, delivered fresh Monday.",
      autoFill: (goal: number) => `Fill to ${goal}`,
      save: (pct: number) => `Save ${pct}%`,
      upgrade: (n: number) => `Make it ${n}`,
      customTier: "Custom",
      customTierSub: "Combo",
      customPrompt: "Special order: Custom / 15-meal combo (10 lunches + 5 breakfasts)",
      flexibleTitle: "Want breakfasts, coquito or a custom plan?",
      flexibleChat: "Ask in chat",
      flexibleWhatsApp: "WhatsApp",
      flexibleMessage: "Hi Chef! I'd like to ask about breakfasts, coquito or a custom plan: ___",
      taxNote: "+ tax & delivery",
      addPlate: "Add a plate",
      pickDish: "Pick a dish to add",
      closePicker: "Close dish list",
      addOne: (dish: string) => `Add one: ${dish}`,
      removeOne: (dish: string) => `Remove one: ${dish}`,
      clear: "Empty cart",
      emptied: "Cart emptied",
      undo: "Undo",
      emptyHint: "Pick any dish to start",
      perMeal: "/plate",
      total: "Est. Box Total",
      slotsFilled: "plates selected",
      checkoutCta: "Checkout",
      deliveryNote: "Mon 3-hr windows · Tue East DFW · Free pickup",
    },
    menuSection: {
      eyebrow: "Weekly Puerto Rican Rotation",
      title: "Cooked Fresh. Rotated Weekly.",
      subtitle:
        "Hit + to add any dish, as many as you want. No artificial flavors, no preservatives — same as we'd cook at home.",
      includedNote: `Best value: 10 for $130.00 or 5 for $70.00. Extra plates are ${EXTRA} more each (${EXTRA5} after 5, ${EXTRA10} after 10).`,
      singlePrice: "single",
      noPhoto: "Photo coming soon",
      inWeeklyBox: "Included in boxes",
      filterAll: "All Dishes",
      filterBoricua: "Boricua Classics",
      filterHorno: "Al Horno",
      filterPasta: "Pasta Favorites",
      add: "Add to Cart",
      inBox: "In Cart",
      addOnsTitle: "Breakfasts, Add-Ons & Seasonal",
      addOnsBody: "Add these to your week — tell us in chat or WhatsApp and Chef adds them to your order.",
      addOnAsk: "Add to my order",
      specialOrder: "Special order",
      specialOrderAsk: "Special order — ask on WhatsApp",
      specialOrderMessage: "Hi Chef! I'd like to ask about a special order of Volcán Mofongo.",
      seasonal: "Seasonal",
      askPrice: "Ask for this week",
      extrasTitle: "Custom & Special Orders",
      extrasBody:
        "Need custom macros, a mid-week drop, or swaps for an allergy? Tell us what you need and Chef will make it work.",
      soupsSoon: "Coming soon: Puerto Rican soups — Mondongo, sopa de pollo & sopa de res.",
      extrasCustomBtn: "Request Custom Meal Prep",
    },
    catalog: {
      eyebrow: "Full Menu & Prices",
      title: "The Complete Boricua Menu",
      subtitle:
        "Individual prices per plate, before tax. Sides may vary with availability or dietary needs. Order any dish by chat or WhatsApp.",
      rulesTitle: "How Pricing Works",
      ruleSingles: "1 or 2 plates",
      ruleSinglesBody: "Each plate at its individual price below, plus tax.",
      ruleCombo: "3-plate combo",
      ruleComboBody: "Any 3 plates from the menu, plus tax.",
      ruleFour: "4 plates",
      ruleFourBody: "3-plate combo + 1 plate at its individual price, plus tax.",
      ruleFourExtra: "+ 1 plate",
      customPlansCta: "Custom Plans — Get a Quote on WhatsApp",
      ruleBoxes: "5 or more plates",
      ruleBoxesBody: `5 for $70.00, 10 for $130.00 ($140.00 minus an automatic $10.00). The 10 box saves ${formatCents(SAVE10.cents)} (${SAVE10.pct}%) vs. a 5 box + 5 extras. Extra plates: ${EXTRA5} each after 5, ${EXTRA10} after 10. Plus tax and delivery.`,
      from: "From",
      perPlate: "/plate",
      thisWeek: "This week",
      order: "Order",
      orderAria: "Order by chat:",
      add: "Add",
      addAria: "Add to cart:",
    },
    delivery: {
      title: "Your delivery fee",
      subtitle: "Enter your ZIP or city to see a suggested fee. You can propose another one and settle it with Chef.",
      inputLabel: "ZIP code or city",
      placeholder: "75023 or Plano",
      unknown: "We don't recognize that place. Try the 5-digit ZIP.",
      far: (label: string) => `${label} is outside our usual route. Ask Chef and you'll get a price.`,
      resultLabel: (label: string) => `Suggested delivery fee to ${label}`,
      distance: (miles: number) => `About ${miles} miles from our kitchen.`,
      tuesday: "This area goes on the Tuesday route.",
      accept: "Works for me",
      propose: "Propose another fee",
      offerLabel: "What would you pay for delivery?",
      less: "One dollar less",
      more: "One dollar more",
      offerSent: (amount: string) => `Your ${amount} offer goes with your order. Chef accepts it or suggests another fee.`,
      confirmNote: "Chef confirms the final fee with you before delivery.",
      whatsapp: "Talk it over with Chef on WhatsApp",
      pickup: "Pickup is always free.",
      pickPlates: "Pick my plates",
      checkout: "Continue with my order",
      totalLabel: "Estimated with delivery",
      beforeTax: "before tax",
    },
    timeline: {
      eyebrow: "How The Week Works",
      title: "From Our Arlington Family Kitchen to Your Table",
      subtitle:
        "We started in 2024 in our family kitchen in Arlington, cooking the food we grew up on. What customers tell us most? \"This tastes like home.\"",
      steps: [
        {
          day: "MON – FRI 8 PM",
          title: "Order Your Weekly or Custom Box",
          desc: "Pick any number of plates from the weekly rotation—or ask for a custom combo (like 10 lunches + 5 breakfasts) or mid-week meal prep. Zero subscriptions required.",
        },
        {
          day: "SATURDAY & SUNDAY",
          title: "Cooked Fresh From Scratch",
          desc: "Every dish is prepared fresh over the weekend with homemade sofrito and authentic Boricua seasoning—never artificial flavors or preservatives.",
        },
        {
          day: "MONDAY · TUESDAY EAST DFW",
          title: "Fresh Delivery Across Arlington & DFW",
          desc: "Monday route runs 6:00 AM–1:00 PM — pick a 3-hour window (e.g. 8:00–11:00 AM or 11:00 AM–2:00 PM). Tuesday route for East DFW (Heath, Forney & nearby), or free pickup. See your suggested delivery fee below.",
        },
        {
          day: "MON – FRI",
          title: "Heat, Eat & Taste Home",
          desc: "Generous, hearty portions ready in minutes—bringing real homemade Boricua comfort to busy schedules, families, and teams.",
        },
      ],
    },
    catering: {
      eyebrow: "Catering & Office Lunches · Arlington & DFW",
      title: "Authentic Puerto Rican Catering for Offices, Clinics & Events",
      subtitle:
        "Feeding Arlington & DFW offices, medical clinics, auto dealerships, and family celebrations with generous trays of homemade Boricua classics made fresh with love.",
      cta: "Request Catering Quote",
      chatCta: "Start a Quote by Chat",
      note: "All catering packages start at the listed price. Final pricing depends on protein selection, sides, service style (trays or individual plates), and delivery area. Message us on WhatsApp at (787) 639-5503 for an exact quote.",
      packages: [
        {
          name: "Small Group (10 people)",
          guests: "10 People",
          price: cateringPrice("small-10", "en"),
          detail:
            "Arroz con gandules, tender roasted pernil and creamy potato salad — for teams and family gatherings. Plus tax & delivery by area.",
          highlight: true,
        },
        {
          name: "Small Group (15 people)",
          guests: "15 People",
          price: cateringPrice("small-15", "en"),
          detail:
            "Arroz con gandules, tender roasted pernil and creamy potato salad, sized for 15. Plus tax & delivery by area.",
        },
        {
          name: "Medium Group (25 people)",
          guests: "25 People",
          price: cateringPrice("medium-25", "en"),
          detail:
            "You choose the proteins, sides and service style, and Chef builds the quote. Plus tax & delivery by area.",
        },
        {
          name: "Large Group (50 people)",
          guests: "50 People",
          price: cateringPrice("large-50", "en"),
          detail:
            "Tender chicken breast in a rich, creamy white sauce with flavorful cilantro rice. Plus tax & delivery by area.",
        },
        {
          name: "Pernil (Catering)",
          guests: "Quoted by Group Size",
          price: cateringPrice("pernil", "en"),
          detail:
            "Rice, tender roast pernil, creamy coditos salad and garlic chicken — the full Boricua party table. Plus tax & delivery by area.",
        },
        {
          name: "Office, Clinic & Dealership Lunches",
          guests: "10+ Guests",
          price: "Custom Per-Head",
          detail:
            "Individually packed or hot-tray Boricua lunch spreads—perfect for Arlington & DFW staff appreciation, clinics, and dealership sales days.",
        },
        {
          name: "Family & Celebration Catering Trays",
          guests: "10 – 150+ Guests",
          price: "Half & Full Trays",
          detail:
            "Arroz mamposteao, pechuga rellena, pernil al horno, pastelón de amarillos, lasaña puertorriqueña and more from our rotation.",
        },
        {
          name: "Custom & Special Meal Prep Orders",
          guests: "Mid-Week or Custom Macros",
          price: "Tailored Menu",
          detail:
            "Need custom protein portions, allergy accommodations, or mid-week meal prep drops? We cook to your exact specs.",
        },
      ],
    },
    testimonials: {
      eyebrow: "This Tastes Like Home",
      title: "Real Boricua Flavor. Loved Across Arlington & DFW.",
      subtitle: "Founded in 2024 · Homemade with love, zero preservatives.",
      items: [
        {
          quote:
            "The arroz con gandules and carne guisada taste just like my abuela's!",
          author: "Carlos M.",
          role: "Weekly Meal Prep Customer · Arlington, TX",
          tag: "Verified Customer",
        },
        {
          quote:
            "Authentic, fresh, and flavorful! Generous portions and top-notch quality.",
          author: "Monica H.",
          role: "Repeat Meal Prep Customer · DFW",
          tag: "Verified Customer",
        },
        {
          quote:
            "Every meal tastes homemade, full of flavor, and made with love.",
          author: "Jessica C.",
          role: "Weekly Box Customer · Arlington, TX",
          tag: "Verified Customer",
        },
      ],
    },
    footer: {
      story:
        "A Puerto Rican family kitchen in Arlington, TX since 2024. We cook the way we were taught — real sofrito, no shortcuts, no preservatives — for busy people, families and offices across DFW.",
      cutoffReminder: "Weekly orders close Friday at 8:00 PM · Delivered fresh Monday across Arlington & DFW (Tuesday for East DFW) · Free pickup available.",
      rights: "All rights reserved.",
    },
    chat: {
      triggerLabel: "Order Here",
      title: "The Chef By The Cooper",
      subtitle: "Ordering line · EN | ES",
      greeting:
        "¡Wepa! You've reached The Chef By The Cooper's kitchen in Arlington. What are we cooking for you?\n\n1. Weekly meal prep — any number of plates, order by Friday 8 PM, delivered Monday\n2. Special order — custom combos, breakfasts, add-ons, mid-week, allergy swaps\n3. Catering — from 10 people: offices, clinics, dealerships, family parties\n\nTap one below or just tell me what you need.",
      placeholder: "Ask about the menu, delivery, catering…",
      send: "Send",
      chips: [
        { label: "Weekly meal prep", intent: "weekly_prep" },
        { label: "Special order", intent: "special_order" },
        { label: "Catering", intent: "catering" },
        { label: "Delivery & pickup", intent: "delivery" },
        { label: "Soups (coming soon)", intent: "soups" },
      ] as { label: string; intent: ChatIntent }[],
    },
  },
  es: {
    brand: "The Chef By The Cooper",
    brandSub: "Meal Prep Puertorriqueño Auténtico y Catering · Arlington, TX y DFW",
    nav: {
      menu: "Menú Semanal",
      prices: "Menú y Precios",
      howItWorks: "Cómo Funciona",
      catering: "Catering",
      reviews: "Reseñas",
      orderNow: "Arma Tu Caja",
    },
    hero: {
      eyebrow: "Arlington, TX y DFW · Cierre de Pedidos Viernes 8:00 PM",
      headlineTop: "Meal Prep Puertorriqueño Auténtico,",
      headlineAccent: "Entregado Fresco.",
      signature: "La Auténtica Experiencia Boricua",
      slogan: "— Directo a Tu Puerta.",
      subhead:
        "Platos boricuas de nuestra rotación semanal, hechos desde cero con nuestro propio sofrito. Ordena antes del viernes 8 PM, cocinamos todo el fin de semana y el lunes te llega a la puerta (martes en el Este de DFW) — o recógelo gratis. Sin contratos, sin suscripciones — comida que sabe a casa.",
      primaryCta: "Armar Mi Caja Semanal",
      secondaryCta: "Ordena por Chat",
      trustBadges: [
        "Sin Contratos ni Suscripciones",
        "Sabor Boricua Hecho en Casa",
        "Ventanas de Entrega de 3h los Lunes",
      ],
      cutoffLabel: "Cierre de Pedidos: Viernes 8:00 PM",
      slotsNote: "Solo cocinamos lo que podemos entregar fresco.",
      cutoffNote: "¿Órdenes especiales o entregas entre semana? Coordínalas directo con el Chef por WhatsApp al (787) 639-5503.",
    },
    boxPreview: {
      title: "Tu Caja Semanal Interactiva",
      subtitle: "Elige la cantidad que quieras. Mejores precios con 5 y 10. Sin contratos, entrega fresca el lunes.",
      autoFill: (goal: number) => `Llenar hasta ${goal}`,
      save: (pct: number) => `Ahorra ${pct}%`,
      upgrade: (n: number) => `Completar ${n}`,
      customTier: "A Medida",
      customTierSub: "Combo",
      customPrompt: "Orden especial: Combo de 15 a medida (10 almuerzos + 5 desayunos)",
      flexibleTitle: "¿Quieres desayunos, coquito o un plan a tu medida?",
      flexibleChat: "Pregunta por chat",
      flexibleWhatsApp: "WhatsApp",
      flexibleMessage: "¡Hola Chef! Quiero preguntar por desayunos, coquito o un plan a mi medida: ___",
      taxNote: "+ impuestos y envío",
      addPlate: "Agregar un plato",
      pickDish: "Escoge un plato para agregar",
      closePicker: "Cerrar lista de platos",
      addOne: (dish: string) => `Agregar uno: ${dish}`,
      removeOne: (dish: string) => `Quitar uno: ${dish}`,
      clear: "Vaciar carrito",
      emptied: "Carrito vacío",
      undo: "Deshacer",
      emptyHint: "Escoge cualquier plato para empezar",
      perMeal: "/plato",
      total: "Total Estimado",
      slotsFilled: "platos elegidos",
      checkoutCta: "Ordenar",
      deliveryNote: "Lun ventanas de 3h · Mar Este DFW · Pickup gratis",
    },
    menuSection: {
      eyebrow: "Rotación Semanal Puertorriqueña",
      title: "Cocinado Fresco. Menú Nuevo Cada Semana.",
      subtitle:
        "Dale + para agregar cualquier plato, los que quieras. Sin sabores artificiales ni conservantes — como lo haríamos en casa.",
      includedNote: `Lo que más rinde: 10 por $130.00 o 5 por $70.00. Los platos extra son ${EXTRA} más c/u (${EXTRA5} después de 5, ${EXTRA10} después de 10).`,
      singlePrice: "suelto",
      noPhoto: "Foto próximamente",
      inWeeklyBox: "Incluido en cajas",
      filterAll: "Todos los Platos",
      filterBoricua: "Clásicos Boricuas",
      filterHorno: "Al Horno",
      filterPasta: "Pastas Favoritas",
      add: "Agregar",
      inBox: "En tu Carrito",
      addOnsTitle: "Desayunos, Extras y de Temporada",
      addOnsBody: "Agrégalos a tu semana — dinos por chat o WhatsApp y el Chef los suma a tu orden.",
      addOnAsk: "Agregar a mi orden",
      specialOrder: "Pedido especial",
      specialOrderAsk: "Pedido especial — pregunta por WhatsApp",
      specialOrderMessage: "¡Hola Chef! Quiero preguntar por un pedido especial de Volcán Mofongo.",
      seasonal: "De temporada",
      askPrice: "Pregunta por esta semana",
      extrasTitle: "Órdenes Especiales y a la Medida",
      extrasBody:
        "¿Necesitas macros a la medida, entrega entre semana o cambios por alergias? Dinos qué necesitas y el Chef lo resuelve.",
      soupsSoon: "Muy pronto: sopas puertorriqueñas — mondongo, sopa de pollo y sopa de res.",
      extrasCustomBtn: "Pedir Meal Prep Personalizado",
    },
    catalog: {
      eyebrow: "Menú Completo y Precios",
      title: "El Menú Boricua Completo",
      subtitle:
        "Precios individuales por plato, antes de impuestos. Los acompañantes pueden variar según disponibilidad o necesidades dietéticas. Ordena cualquier plato por chat o WhatsApp.",
      rulesTitle: "Cómo Funcionan los Precios",
      ruleSingles: "1 o 2 platos",
      ruleSinglesBody: "Cada plato a su precio individual, más impuestos.",
      ruleCombo: "Combo de 3 platos",
      ruleComboBody: "Cualquier 3 platos del menú, más impuestos.",
      ruleFour: "4 platos",
      ruleFourBody: "Combo de 3 + 1 plato a su precio individual, más impuestos.",
      ruleFourExtra: "+ 1 plato",
      customPlansCta: "Planes Personalizados — Cotiza por WhatsApp",
      ruleBoxes: "5 platos o más",
      ruleBoxesBody: `5 por $70.00, 10 por $130.00 ($140.00 menos $10.00 automático). La caja de 10 ahorra ${formatCents(SAVE10.cents)} (${SAVE10.pct}%) vs. una caja de 5 + 5 extras. Platos extra: ${EXTRA5} c/u después de 5, ${EXTRA10} después de 10. Más impuestos y delivery.`,
      from: "Desde",
      perPlate: "/plato",
      thisWeek: "Esta semana",
      order: "Ordenar",
      orderAria: "Ordenar por chat:",
      add: "Agregar",
      addAria: "Agregar al carrito:",
    },
    delivery: {
      title: "Tu delivery",
      subtitle: "Pon tu ZIP o ciudad y mira el precio sugerido. Puedes proponer otro y hablarlo con el Chef.",
      inputLabel: "ZIP o ciudad",
      placeholder: "75023 o Plano",
      unknown: "No reconocemos ese lugar. Prueba con el ZIP de 5 números.",
      far: (label: string) => `${label} queda fuera de nuestra ruta normal. Pregúntale al Chef y te da un precio.`,
      resultLabel: (label: string) => `Delivery sugerido a ${label}`,
      distance: (miles: number) => `A unas ${miles} millas de nuestra cocina.`,
      tuesday: "Esta área va en la ruta del martes.",
      accept: "Me parece bien",
      propose: "Proponer otro precio",
      offerLabel: "¿Cuánto pagarías por el delivery?",
      less: "Bajar un dólar",
      more: "Subir un dólar",
      offerSent: (amount: string) => `Tu oferta de ${amount} va con tu pedido. El Chef la acepta o te propone otro precio.`,
      confirmNote: "El Chef confirma el precio final contigo antes de entregar.",
      whatsapp: "Hablarlo con el Chef por WhatsApp",
      pickup: "El pickup siempre es gratis.",
      pickPlates: "Escoger mis platos",
      checkout: "Seguir con mi pedido",
      totalLabel: "Estimado con delivery",
      beforeTax: "antes de impuestos",
    },
    timeline: {
      eyebrow: "Cómo Funciona La Semana",
      title: "De Nuestra Cocina Familiar en Arlington a Tu Mesa",
      subtitle:
        "Empezamos en 2024 en la cocina de nuestra familia en Arlington, cocinando la comida con la que crecimos. ¿Lo que más nos dicen? \"Esto sabe a casa.\"",
      steps: [
        {
          day: "LUN – VIE 8 PM",
          title: "Ordena Tu Caja Semanal o Especial",
          desc: "Elige la cantidad de platos que quieras de la rotación semanal—o pide un combo a medida (como 10 almuerzos + 5 desayunos) o meal prep entre semana. Sin suscripción obligatoria.",
        },
        {
          day: "SÁBADO Y DOMINGO",
          title: "Cocinado Fresco Desde Cero",
          desc: "Cada plato se prepara fresco el fin de semana con sofrito casero y sazón boricua auténtica—sin sabores artificiales ni conservantes.",
        },
        {
          day: "LUNES · MARTES ESTE DFW",
          title: "Entrega Fresca en Arlington y DFW",
          desc: "La ruta del lunes va de 6:00 AM a 1:00 PM — escoge una ventana de 3 horas (ej. 8:00–11:00 AM o 11:00 AM–2:00 PM). Ruta del martes para el Este de DFW (Heath, Forney y cerca), o pickup gratis. Mira tu delivery sugerido aquí abajo.",
        },
        {
          day: "LUN – VIE",
          title: "Calienta, Come y Siente el Sabor de Casa",
          desc: "Porciones generosas listas en minutos—llevando auténtico sazón boricua hecho en casa a personas ocupadas, familias y oficinas.",
        },
      ],
    },
    catering: {
      eyebrow: "Catering y Almuerzos de Oficina · Arlington y DFW",
      title: "Catering Puertorriqueño Auténtico para Oficinas, Clínicas y Eventos",
      subtitle:
        "Alimentamos oficinas, clínicas médicas, concesionarios de autos y celebraciones familiares en Arlington y DFW con bandejas generosas hechas en casa con amor.",
      cta: "Solicitar Cotización de Catering",
      chatCta: "Cotiza por Chat",
      note: "Todos los paquetes de catering comienzan desde el precio indicado. El total final varía según la selección de proteínas, acompañamientos, estilo de servicio (bandejas o platos individuales) y zona de entrega. Escríbenos por WhatsApp al (787) 639-5503 para tu cotización exacta.",
      packages: [
        {
          name: "Grupo Pequeño (10 personas)",
          guests: "10 Personas",
          price: cateringPrice("small-10", "es"),
          detail:
            "Arroz con gandules, pernil asado tierno y ensalada de papa cremosa — para equipos y reuniones familiares. Más impuestos y envío según el área.",
          highlight: true,
        },
        {
          name: "Grupo Pequeño (15 personas)",
          guests: "15 Personas",
          price: cateringPrice("small-15", "es"),
          detail:
            "Arroz con gandules, pernil asado tierno y ensalada de papa cremosa, en porción para 15. Más impuestos y envío según el área.",
        },
        {
          name: "Grupo Mediano (25 personas)",
          guests: "25 Personas",
          price: cateringPrice("medium-25", "es"),
          detail:
            "Tú escoges las proteínas, acompañamientos y estilo de servicio, y el Chef te arma la cotización. Más impuestos y envío según el área.",
        },
        {
          name: "Grupo Grande (50 personas)",
          guests: "50 Personas",
          price: cateringPrice("large-50", "es"),
          detail:
            "Pechuga tierna en salsa blanca cremosa con arroz con cilantro. Más impuestos y envío según el área.",
        },
        {
          name: "Pernil (Catering)",
          guests: "Cotización según el Grupo",
          price: cateringPrice("pernil", "es"),
          detail:
            "Arroz, pernil asado tierno, ensalada de coditos cremosa y pollo al ajillo — la mesa boricua completa. Más impuestos y envío según el área.",
        },
        {
          name: "Almuerzos para Oficinas, Clínicas y Concesionarios",
          guests: "10+ Personas",
          price: "Cotización por Persona",
          detail:
            "Bandejas calientes o platos individuales boricuas—ideales para equipos de trabajo, clínicas y días de ventas en Arlington y DFW.",
        },
        {
          name: "Bandejas Familiares y Eventos Especiales",
          guests: "10 – 150+ Invitados",
          price: "Bandejas Medianas y Grandes",
          detail:
            "Arroz mamposteao, pechuga rellena, pernil al horno, pastelón de amarillos, lasaña puertorriqueña y más de nuestra rotación.",
        },
        {
          name: "Órdenes de Meal Prep Personalizadas / Especiales",
          guests: "Mitad de Semana o Macros a Medida",
          price: "Menú a Tu Medida",
          detail:
            "¿Necesitas porciones específicas de proteína, ajustes por alergias o entregas entre semana? Cocinamos según tus especificaciones.",
        },
      ],
    },
    testimonials: {
      eyebrow: "Esto Sabe a Casa",
      title: "Sabor Boricua Real. Favorito en Arlington y DFW.",
      subtitle: "Fundado en 2024 · Hecho en casa con amor, sin conservantes.",
      items: [
        {
          quote:
            "¡El arroz con gandules y la carne guisada saben exactamente como los de mi abuela!",
          author: "Carlos M.",
          role: "Cliente de Meal Prep Semanal · Arlington, TX",
          tag: "Cliente Verificado",
        },
        {
          quote:
            "¡Auténtico, fresco y lleno de sabor! Porciones generosas y calidad de primera.",
          author: "Monica H.",
          role: "Clienta Frecuente · DFW",
          tag: "Clienta Verificada",
        },
        {
          quote:
            "Cada comida sabe a hecha en casa, llena de sabor y preparada con amor.",
          author: "Jessica C.",
          role: "Clienta de Caja Semanal · Arlington, TX",
          tag: "Clienta Verificada",
        },
      ],
    },
    footer: {
      story:
        "Una cocina familiar puertorriqueña en Arlington, TX desde 2024. Cocinamos como nos enseñaron — sofrito de verdad, sin atajos, sin conservantes — para gente ocupada, familias y oficinas en todo DFW.",
      cutoffReminder:
        "Pedidos semanales cierran el viernes a las 8:00 PM · Entrega fresca el lunes en Arlington y DFW (martes en el Este de DFW) · Pickup gratis disponible.",
      rights: "Todos los derechos reservados.",
    },
    chat: {
      triggerLabel: "Ordena Aquí",
      title: "The Chef By The Cooper",
      subtitle: "Línea de pedidos · EN | ES",
      greeting:
        "¡Wepa! Llegaste a la cocina de The Chef By The Cooper en Arlington. ¿Qué te cocinamos?\n\n1. Meal prep semanal — la cantidad que quieras, ordena antes del viernes 8 PM y te llega el lunes\n2. Orden especial — combos a medida, desayunos, extras, entre semana, cambios por alergias\n3. Catering — desde 10 personas: oficinas, clínicas, concesionarios, fiestas familiares\n\nToca una opción o dime qué necesitas.",
      placeholder: "Pregunta por el menú, entregas, catering…",
      send: "Enviar",
      chips: [
        { label: "Meal prep semanal", intent: "weekly_prep" },
        { label: "Orden especial", intent: "special_order" },
        { label: "Catering", intent: "catering" },
        { label: "Entrega y pickup", intent: "delivery" },
        { label: "Sopas (muy pronto)", intent: "soups" },
      ] as { label: string; intent: ChatIntent }[],
    },
  },
} as const;
