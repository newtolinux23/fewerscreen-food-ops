import "server-only";
import type { PricedOrder } from "@/lib/orders";

/**
 * Minimal PostgREST client (edge-safe fetch). Writes go through the
 * public.create_order() RPC defined in supabase/schema.sql so customer upsert,
 * order and items land atomically. Service-role key never reaches the browser.
 * Env: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY (secret).
 */
export function supabaseConfigured(): boolean {
  return Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

export interface RecordOptions {
  orderRef: string;
  status: "new" | "pending_payment";
  square?: { paymentLinkId: string; paymentLinkUrl: string; orderId: string | null } | null;
}

export async function recordOrder(order: PricedOrder, opts: RecordOptions): Promise<string> {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY as string;
  const res = await fetch(`${process.env.SUPABASE_URL}/rest/v1/rpc/create_order`, {
    method: "POST",
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      p_order: {
        ...order,
        orderRef: opts.orderRef,
        status: opts.status,
        square: opts.square ?? null,
      },
    }),
  });
  if (!res.ok) {
    throw new Error(`supabase_error:http_${res.status}`);
  }
  return (await res.json()) as string;
}
