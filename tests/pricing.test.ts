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

test("6-9 plates are priced as the 10-meal box being filled; 0 and 11+ have no quote", () => {
  for (const n of [6, 7, 8, 9]) assert.equal(cents({ "pechuga-rellena": n }), 13000);
  assert.equal(quotePlates({}), null);
  assert.equal(quotePlates({ "pechuga-rellena": 11 }), null);
});

const order = (size: number, items: { plateId: string; qty: number }[]) => ({
  type: "weekly_prep",
  locale: "en",
  customer: { name: "Test", phone: "8175550100" },
  delivery: { address: "1 Main St, Arlington 76010", window: TENANT.ordering.deliveryWindows[0] },
  box: { tierSize: size, items },
  subtotalCents: 1,
});

test("server prices boxes itself and ignores client prices", () => {
  for (const [size, expected] of [[5, 7000], [10, 13000]]) {
    const r = validateOrder(order(size, [{ plateId: "pechuga-rellena", qty: size }]));
    assert.equal(r.ok && r.value.subtotalCents, expected);
  }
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
