import "server-only";
import { kitchenSummary, plateName, type PricedOrder } from "@/lib/orders";
import { SITE_URL, TENANT } from "@/lib/tenant";

/**
 * Square Payment Links (Checkout API). Edge-safe: plain fetch, no SDK.
 * Env (Worker secrets / vars):
 *   SQUARE_ENVIRONMENT   "sandbox" (default) | "production"
 *   SQUARE_ACCESS_TOKEN  secret
 *   SQUARE_LOCATION_ID   var
 *   SQUARE_VERSION       optional API version pin
 */
const BASE = {
  sandbox: "https://connect.squareupsandbox.com",
  production: "https://connect.squareup.com",
} as const;

export function squareConfigured(): boolean {
  return Boolean(process.env.SQUARE_ACCESS_TOKEN && process.env.SQUARE_LOCATION_ID);
}

export function squareEnvironment(): keyof typeof BASE {
  return process.env.SQUARE_ENVIRONMENT === "production" ? "production" : "sandbox";
}

export interface PaymentLink {
  id: string;
  url: string;
  orderId: string | null;
}

export async function createPaymentLink(
  order: PricedOrder,
  orderRef: string
): Promise<PaymentLink> {
  if (!order.box || order.subtotalCents == null) throw new Error("not_a_box_order");
  const env = squareEnvironment();
  const currency = TENANT.ordering.currency;
  const tierLabel = `${order.box.tierSize} ${order.box.tierSize === 1 ? "Plate" : "Plates"} · ${TENANT.name}`;

  const lineItems: Record<string, unknown>[] = [
    {
      name: tierLabel,
      quantity: "1",
      base_price_money: { amount: order.subtotalCents, currency },
      note: order.box.items
        .map((i) => `${i.qty}x ${plateName(i.plateId)}`)
        .join(", ")
        .slice(0, 2000),
    },
  ];
  if (order.deliveryFeeCents) {
    lineItems.push({
      name: "Monday delivery · Arlington/DFW",
      quantity: "1",
      base_price_money: { amount: order.deliveryFeeCents, currency },
    });
  }

  // Square: max 10 metadata entries, values <= 255 chars, no nulls.
  const a = order.attribution;
  const metadata = Object.fromEntries(
    Object.entries({
      tenant: order.tenantId,
      order_ref: orderRef,
      order_type: order.type,
      src: a.src,
      utm_source: a.utm_source,
      utm_medium: a.utm_medium,
      utm_campaign: a.utm_campaign,
      utm_content: a.utm_content,
      delivery_window: order.delivery.window,
      mofongo: order.mofongoProtein,
    })
      .filter(([, v]) => v != null && v !== "")
      .map(([k, v]) => [k, String(v).slice(0, 255)])
  );

  const res = await fetch(`${BASE[env]}/v2/online-checkout/payment-links`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.SQUARE_ACCESS_TOKEN}`,
      "Content-Type": "application/json",
      "Square-Version": process.env.SQUARE_VERSION ?? "2025-01-23",
    },
    body: JSON.stringify({
      idempotency_key: orderRef,
      order: {
        location_id: process.env.SQUARE_LOCATION_ID,
        reference_id: orderRef.slice(0, 40),
        line_items: lineItems,
        metadata,
      },
      checkout_options: {
        redirect_url: `${SITE_URL}/?paid=1&ref=${encodeURIComponent(orderRef)}`,
        ask_for_shipping_address: false,
      },
      payment_note: kitchenSummary(order).slice(0, 500),
    }),
  });

  const json = (await res.json().catch(() => ({}))) as {
    payment_link?: { id: string; url: string; order_id?: string };
    errors?: { code: string; detail?: string }[];
  };
  if (!res.ok || !json.payment_link) {
    const code = json.errors?.[0]?.code ?? `http_${res.status}`;
    throw new Error(`square_error:${code}`);
  }
  return {
    id: json.payment_link.id,
    url: json.payment_link.url,
    orderId: json.payment_link.order_id ?? null,
  };
}
