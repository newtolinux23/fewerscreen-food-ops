import { NextResponse } from "next/server";
import { validateOrder } from "@/lib/orders";
import { recordOrder, supabaseConfigured } from "@/lib/supabase";

/**
 * POST /api/orders — special_order | catering requests (quoted, not prepaid).
 * 200 { ref }        recorded for /ops
 * 400 { error }      validation error
 * 503 { error }      storage offline -> client falls back to text-the-kitchen
 */
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = validateOrder(body);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
  const order = parsed.value;
  if (order.type === "weekly_prep") {
    return NextResponse.json({ error: "use_checkout_endpoint" }, { status: 400 });
  }
  if (!supabaseConfigured()) {
    return NextResponse.json({ error: "ordering_offline" }, { status: 503 });
  }

  const ref = crypto.randomUUID();
  try {
    await recordOrder(order, { orderRef: ref, status: "new" });
  } catch (err) {
    console.error("orders.record_failed", (err as Error).message);
    return NextResponse.json({ error: "ordering_offline" }, { status: 503 });
  }
  return NextResponse.json({ ref });
}
