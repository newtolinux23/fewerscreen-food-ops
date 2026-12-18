import { estimateDelivery, parseFeeOffer } from "@/lib/delivery";
import { kitchenReceipt } from "@/lib/receipt";
import assert from "node:assert/strict";
import { test } from "node:test";
import { COPY, EXTRAS, FULL_MENU, WEEKLY_MENU } from "@/data/storefront";
import { validateOrder } from "@/lib/orders";
import { boxSavings, nextBox, quotePlates } from "@/lib/pricing";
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

test("plates beyond a 5 or 10 box cost $0.75 more each; full tens are boxes", () => {
  const expected: Record<number, number> = {
    6: 8475, 7: 9950, 8: 11425, 9: 12900, 11: 14375, 12: 15750, 15: 19875, 19: 25375, 20: 26000, 21: 27375, 30: 39000,
  };
  for (const [n, c] of Object.entries(expected)) assert.equal(cents({ "pechuga-rellena": Number(n) }), c, `${n} plates`);
  const q = quotePlates({ "pechuga-rellena": 12 });
  assert.deepEqual([q?.extraPlates, q?.extraEachCents, q?.surchargeCents], [2, 1375, 150]);
});

test("box savings: 10 vs. a 5 box + 5 extras, 5 vs. those plates on their own", () => {
  assert.deepEqual(boxSavings({ "pechuga-rellena": 10 }), { cents: 1375, pct: 9 });
  assert.deepEqual(boxSavings({ "carne-frita": 5 }), { cents: 745, pct: 9 });
  assert.deepEqual(boxSavings({ "pechuga-rellena": 5 }), { cents: 1495, pct: 17 });
  assert.equal(boxSavings({ "pechuga-rellena": 7 }), null);
});

test("next box: what it takes to reach the offer", () => {
  assert.deepEqual(nextBox({ "pechuga-rellena": 3 }), { size: 5, add: 2, cents: 2500 });
  assert.deepEqual(nextBox({ "pechuga-rellena": 7 }), { size: 10, add: 3, cents: 3050 });
  assert.deepEqual(nextBox({ "pechuga-rellena": 9 }), { size: 10, add: 1, cents: 100 });
  assert.deepEqual(nextBox({ "pechuga-rellena": 12 }), { size: 20, add: 8, cents: 10250 });
  assert.equal(nextBox({ "pechuga-rellena": 10 }), null);
  assert.equal(nextBox({}), null);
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
  const expected: Record<number, number> = { 1: p, 2: 2 * p, 3: 4500, 4: 4500 + p, 5: 7000, 7: 9950, 10: 13000, 12: 15750 };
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

const fee = (place: string) => {
  const e = estimateDelivery(place);
  return e?.status === "ok" ? e.feeCents : e?.status ?? null;
};

test("suggested delivery fee lands close to Chef's own prices", () => {
  const close = (places: string[], cents: number, within: number) => {
    for (const p of places) assert.ok(Math.abs((fee(p) as number) - cents) <= within, `${p}: ${fee(p)} vs ${cents}`);
  };
  close(["76001", "Arlington", "76010", "76011", "76018"], 1500, 0);
  close(["76006"], 1848, 100);
  close(["Watauga", "76148", "Grapevine", "76051"], 3500, 300);
  close(["Frisco", "75033", "75034", "75035", "75036"], 5500, 300);
  close(["Irving", "75039", "75062"], 1848, 0);
  close(["Heath", "75032", "Forney", "75126"], 6532, 0);
});

test("suggested delivery fee grows with distance; Heath/Forney stay on the Tuesday route", () => {
  const order = ["76001", "Mansfield", "Watauga", "Dallas", "Plano", "Frisco"].map((p) => fee(p) as number);
  for (let i = 1; i < order.length; i++) assert.ok(order[i] >= order[i - 1], `${order}`);
  for (const p of ["Heath", "Forney 75126"]) {
    const x = estimateDelivery(p);
    assert.ok(x?.status === "ok" && x.zone?.day === "tuesday", p);
  }
});

test("delivery estimate reads the city and ZIP, not the street or house number", () => {
  assert.equal(fee("500 Irving Blvd, Dallas, TX 75207"), fee("75207"));
  assert.equal(fee("500 Arlington Ave, Dallas"), fee("Dallas"));
  assert.equal(fee("76010 Main St, Frisco"), fee("Frisco"));
  assert.equal(fee("12345 Elm St, Plano, TX 75023-1234"), fee("75023"));
  assert.equal(fee("10001"), "far");
  assert.equal(fee("7601"), null);
  assert.equal(fee("hello"), null);
  assert.equal(fee("Pickup"), null);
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
  const v = send({ feeOfferCents: 1200, feeAccepted: true, feeEstimateCents: 1 });
  assert.equal(v.delivery.feeOfferCents, 1200);
  assert.equal(v.delivery.feeAccepted, false);
  assert.equal(v.delivery.feeEstimateCents, fee("76010"));
  assert.equal(v.deliveryFeeCents, null);
  assert.equal(send({ feeAccepted: true }).delivery.feeAccepted, true);
  for (const bad of [-1, 1.5, 99999999, "1200"]) assert.equal(send({ feeOfferCents: bad }).delivery.feeOfferCents, null);
  const pickup = send({ window: TENANT.ordering.pickupWindow, feeOfferCents: 1200 });
  assert.equal(pickup.delivery.feeOfferCents, null);
  assert.equal(pickup.delivery.feeEstimateCents, null);
});

test("kitchen ticket shows estimate, offer and a reply link to the customer", () => {
  const base = order(5, [{ plateId: "pechuga-rellena", qty: 5 }]);
  const ticket = (delivery: object, f: "whatsapp" | "sms" = "whatsapp") =>
    kitchenReceipt({ ...base, type: "weekly_prep", locale: "en", delivery: { ...base.delivery, ...delivery } }, f);
  const t = ticket({ feeOfferCents: 1200 });
  assert.match(t, new RegExp(`Suggested \\$${((fee("76010") as number) / 100).toFixed(2)}`));
  assert.match(t, /Customer offers \$12\.00/);
  assert.match(t, /https:\/\/wa\.me\/18175550100\?text=\S*12\.00/);
  assert.match(ticket({ feeAccepted: true }), /Customer OK with suggested fee/);
  const p = ticket({ window: TENANT.ordering.pickupWindow, address: "Pickup", feeOfferCents: 1200 });
  assert.doesNotMatch(p, /wa\.me|offers/);
});
