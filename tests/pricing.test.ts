import { estimateDelivery, parseFeeOffer } from "@/lib/delivery";
import { kitchenReceipt } from "@/lib/receipt";
import assert from "node:assert/strict";
import { test } from "node:test";
import { COPY, EXTRAS, FULL_MENU, WEEKLY_MENU } from "@/data/storefront";
import { validateOrder } from "@/lib/orders";
import { quotePlates } from "@/lib/pricing";
import { TENANT } from "@/lib/tenant";

const cents = (items: Record<string, number>) => quotePlates(items)?.subtotalCents;

test("1 plate: its own price", () => {
  assert.equal(cents({ "carne-frita": 1 }), 1549);
  assert.equal(cents({ camarones: 1 }), 1899);
});

test("2 plates: each at its own price", () => {
  assert.equal(cents({ "pechuga-rellena": 1, "pernil-al-horno": 1 }), 1699 + 1649);
  assert.equal(cents({ camarones: 2 }), 3798);
});

test("3 plates: $45.00 combo, whatever the dishes", () => {
  assert.equal(cents({ camarones: 3 }), 4500);
  assert.equal(cents({ "pechuga-rellena": 1, "costillas-al-horno": 1, "pernil-al-horno": 1 }), 4500);
});

test("4 plates: combo + 1 plate at its own price (the lowest-priced one)", () => {
  assert.equal(cents({ "pechuga-rellena": 4 }), 4500 + 1699);
  assert.equal(cents({ "costillas-al-horno": 3, "pernil-al-horno": 1 }), 4500 + 1649);
});

test("5 plates: $70.00", () => {
  const q = quotePlates({ "pechuga-rellena": 5 });
  assert.equal(q?.subtotalCents, 7000);
  assert.equal(q?.discountCents, 0);
});

test("10 plates: $140.00 minus automatic $10.00 = $130.00", () => {
  const q = quotePlates({ "pechuga-rellena": 6, "pernil-al-horno": 4 });
  assert.equal(q?.baseCents, 14000);
  assert.equal(q?.discountCents, 1000);
  assert.equal(q?.subtotalCents, 13000);
});

test("any other count: $14.00 a plate from 5, $13.00 a plate from 10", () => {
  const expected: Record<number, number> = { 6: 8400, 7: 9800, 8: 11200, 9: 12600, 11: 14300, 12: 15600, 15: 19500, 30: 39000 };
  for (const [n, c] of Object.entries(expected)) assert.equal(cents({ "pechuga-rellena": Number(n) }), c, `${n} plates`);
});

test("adding a plate never lowers the total", () => {
  for (const id of ["carne-frita", "camarones", "pechuga-rellena"])
    for (let n = 2; n <= 30; n++) assert.ok(cents({ [id]: n })! >= cents({ [id]: n - 1 })!, `${id} ${n}`);
});

test("empty cart and more than the maximum have no price", () => {
  assert.equal(quotePlates({}), null);
  assert.equal(quotePlates({ "pechuga-rellena": 31 }), null);
});

const order = (size: number, items: { plateId: string; qty: number }[]) => ({
  type: "weekly_prep",
  locale: "en",
  customer: { name: "Test", phone: "8175550100" },
  delivery: { address: "1 Main St, Arlington 76010", window: TENANT.ordering.deliveryWindows[0] },
  box: { tierSize: size, items },
  subtotalCents: 1,
});

test("server accepts any count, prices it itself and ignores client prices", () => {
  const p = 1699;
  const expected: Record<number, number> = { 1: p, 2: 2 * p, 3: 4500, 4: 4500 + p, 5: 7000, 7: 9800, 10: 13000, 12: 15600 };
  for (const [n, c] of Object.entries(expected)) {
    const r = validateOrder(order(Number(n), [{ plateId: "pechuga-rellena", qty: Number(n) }]));
    assert.equal(r.ok && r.value.subtotalCents, c, `${n} plates`);
  }
});

test("server rejects empty, oversized and mismatched carts", () => {
  const err = (size: number, items: { plateId: string; qty: number }[]) => {
    const r = validateOrder(order(size, items));
    return r.ok ? null : r.error;
  };
  assert.equal(err(0, []), "box_incomplete");
  assert.equal(err(7, [{ plateId: "pechuga-rellena", qty: 5 }]), "box_incomplete");
  assert.equal(err(31, [{ plateId: "pechuga-rellena", qty: 31 }]), "invalid_items");
  assert.equal(err(40, [{ plateId: "pechuga-rellena", qty: 20 }, { plateId: "pernil-al-horno", qty: 20 }]), "invalid_items");
});

test("server rejects Volcan Mofongo in a weekly box", () => {
  const r = validateOrder(order(5, [{ plateId: "volcan-mofongo", qty: 5 }]));
  assert.deepEqual(r, { ok: false, error: "invalid_items" });
});

test("official plate prices", () => {
  const p = TENANT.individualPricing.plates;
  const expected: Record<string, number> = {
    camarones: 1899, "bistec-encebollado": 1799, "costillas-al-horno": 1749, "pastelon-amarillos": 1749,
    "pechuga-milanesa": 1749, "salmon-al-horno": 1749, "pechuga-rellena": 1699, "spanish-spaghetti": 1599,
    "carne-frita": 1549, "pasta-alfredo": 1549, "pollo-asado": 1549,
  };
  for (const [id, c] of Object.entries(expected)) assert.equal(p[id], c, id);
  assert.equal(Math.min(...Object.values(p)), 1549);
  assert.equal(Math.max(...Object.values(p)), 1899);
  assert.ok(Object.values(p).every((c) => c % 100 !== 50), "no price ends in .50");
  for (const d of [...WEEKLY_MENU, ...FULL_MENU]) assert.ok(p[d.id], `${d.id} has a price`);
});

test("catering starting prices", () => {
  assert.deepEqual(TENANT.catering.packages.map((x) => x.priceCents), [16000, 24000, 36000, 59900, 19900]);
});

test("retired items are gone from all copy and config", () => {
  const all = JSON.stringify([COPY, EXTRAS, FULL_MENU, WEEKLY_MENU, TENANT]);
  assert.doesNotMatch(all, /guine[ií]t/i);
  assert.doesNotMatch(all, /85\.00|89\.95|117\.47|8500|8995|11747|\$235|\$320|\$340/);
  assert.doesNotMatch(all, /lim[oó]n|lemon|flat local/i);
});

test("EN and ES copy have the same keys", () => {
  const keys = (o: unknown, p = ""): string[] =>
    o && typeof o === "object" ? Object.entries(o).flatMap(([k, v]) => keys(v, `${p}.${k}`)) : [p];
  assert.deepEqual(keys(COPY.es), keys(COPY.en));
});

const range = (place: string) => {
  const e = estimateDelivery(place);
  return e?.status === "ok" ? [e.minCents, e.maxCents] : e?.status ?? null;
};

test("delivery estimate keeps Chef's quoted rates", () => {
  for (const p of ["Arlington", "76010", "irving", "1 Main St, Irving, TX 75061"]) assert.deepEqual(range(p), [1500, 1848], p);
  for (const p of ["Watauga", "Grapevine TX 76051"]) assert.deepEqual(range(p), [3500, 3500], p);
  assert.deepEqual(range("75034"), [5500, 5500]);
  for (const p of ["Heath", "Forney 75126"]) assert.deepEqual(range(p), [6532, 6532], p);
});

test("delivery estimate uses base + miles elsewhere and grows with distance", () => {
  const mid = (p: string) => { const r = range(p) as number[]; return (r[0] + r[1]) / 2; };
  assert.ok(mid("Grand Prairie") < mid("Fort Worth") && mid("Fort Worth") < mid("Dallas") && mid("Dallas") < mid("Plano"));
  for (const p of ["Grand Prairie", "Dallas", "75023"]) {
    const [lo, hi] = range(p) as number[];
    assert.ok(lo >= 1500 && lo < hi && lo % 100 === 0 && hi % 100 === 0, p);
  }
});

test("delivery estimate reads the city and ZIP, not the street or house number", () => {
  assert.deepEqual(range("500 Irving Blvd, Dallas, TX 75207"), range("75207"));
  assert.deepEqual(range("500 Arlington Ave, Dallas"), range("Dallas"));
  assert.deepEqual(range("76010 Main St, Frisco"), range("Frisco"));
  assert.deepEqual(range("12345 Elm St, Plano, TX 75023-1234"), range("75023"));
  assert.equal(range("10001"), "far");
  assert.equal(range("7601"), null);
  assert.equal(range("hello"), null);
  assert.equal(range("Pickup"), null);
});

test("fee offers are parsed and bounded", () => {
  assert.equal(parseFeeOffer("how about $20?"), 2000);
  assert.equal(parseFeeOffer("12.50"), 1250);
  assert.equal(parseFeeOffer("12,5"), 1250);
  assert.equal(parseFeeOffer("no sé"), null);
  assert.equal(parseFeeOffer("$9000"), null);
});

test("server keeps the customer's fee offer, computes the estimate itself and never charges it", () => {
  const base = order(5, [{ plateId: "pechuga-rellena", qty: 5 }]);
  const send = (delivery: object) => {
    const r = validateOrder({ ...base, delivery: { ...base.delivery, ...delivery } });
    assert.ok(r.ok);
    return r.value;
  };
  const v = send({ feeOfferCents: 1200, feeAccepted: true, feeEstimate: { minCents: 1, maxCents: 1 } });
  assert.equal(v.delivery.feeOfferCents, 1200);
  assert.equal(v.delivery.feeAccepted, false);
  assert.deepEqual(v.delivery.feeEstimate, { minCents: 1500, maxCents: 1848 });
  assert.equal(v.deliveryFeeCents, null);
  assert.equal(send({ feeAccepted: true }).delivery.feeAccepted, true);
  for (const bad of [-1, 1.5, 99999999, "1200"]) assert.equal(send({ feeOfferCents: bad }).delivery.feeOfferCents, null);
  const pickup = send({ window: TENANT.ordering.pickupWindow, feeOfferCents: 1200 });
  assert.equal(pickup.delivery.feeOfferCents, null);
  assert.equal(pickup.delivery.feeEstimate, null);
});

test("kitchen ticket shows estimate, offer and a reply link to the customer", () => {
  const base = order(5, [{ plateId: "pechuga-rellena", qty: 5 }]);
  const ticket = (delivery: object, f: "whatsapp" | "sms" = "whatsapp") =>
    kitchenReceipt({ ...base, type: "weekly_prep", locale: "en", delivery: { ...base.delivery, ...delivery } }, f);
  const t = ticket({ feeOfferCents: 1200 });
  assert.match(t, /est\. \$15\.00–\$18\.48/);
  assert.match(t, /Customer offers \$12\.00/);
  assert.match(t, /https:\/\/wa\.me\/18175550100\?text=\S*12\.00/);
  assert.match(ticket({ feeAccepted: true }), /Customer OK with estimate/);
  const p = ticket({ window: TENANT.ordering.pickupWindow, address: "Pickup", feeOfferCents: 1200 });
  assert.doesNotMatch(p, /wa\.me|offers/);
});
