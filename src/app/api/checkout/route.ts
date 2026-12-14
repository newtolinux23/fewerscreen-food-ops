import { NextResponse } from "next/server";
import { validateOrder } from "@/lib/orders";
import { createPaymentLink, squareConfigured, squareEnvironment } from "@/lib/square";
import { recordOrder, supabaseConfigured } from "@/lib/supabase";

/**
 * POST /api/checkout — weekly_prep box -> Square Payment Link.
 * 200 { url, ref }            payment link ready (redirect the shopper)
 * 200 { url: null, ref }      recorded, Square not configured; kitchen follows up
 * 4xx { error }               validation error (client re-asks the missing field)
 * 502/503 { error }           client falls back to text-the-kitchen
 */
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = validateOrder(body);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
  const order = parsed.value;
  if (order.type !== "weekly_prep") {
    return NextResponse.json({ error: "use_orders_endpoint" }, { status: 400 });
  }

  const ref = crypto.randomUUID();

  if (!squareConfigured()) {
    if (!supabaseConfigured()) {
      return NextResponse.json({ error: "ordering_offline" }, { status: 503 });
    }
    try {
      await recordOrder(order, { orderRef: ref, status: "new" });
      return NextResponse.json({ url: null, ref });
    } catch (err) {
      console.error("checkout.record_failed", (err as Error).message);
      return NextResponse.json({ error: "ordering_offline" }, { status: 503 });
    }
  }

  let link;
  try {
    link = await createPaymentLink(order, ref);
  } catch (err) {
    console.error("checkout.square_failed", squareEnvironment(), (err as Error).message);
    return NextResponse.json({ error: "payment_link_failed" }, { status: 502 });
  }

  if (supabaseConfigured()) {
    // Square already holds the full order in its note + metadata, so a DB
    // hiccup must not block payment. Log and continue.
    await recordOrder(order, {
      orderRef: ref,
      status: "pending_payment",
      square: { paymentLinkId: link.id, paymentLinkUrl: link.url, orderId: link.orderId },
    }).catch((err) => console.error("checkout.record_failed", (err as Error).message));
  }

  return NextResponse.json({ url: link.url, ref });
}
