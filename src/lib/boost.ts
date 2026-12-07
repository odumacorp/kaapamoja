import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

export const BOOST_DAYS = [3, 7, 30] as const;
const DEFAULT_PRICES: Record<string, number> = { "3": 300, "7": 600, "30": 2000 };

export async function boostPrices(): Promise<Record<string, number>> {
  try {
    const { data } = await createAdminClient().from("app_settings").select("value").eq("key", "boost_prices").maybeSingle();
    return { ...DEFAULT_PRICES, ...((data?.value as Record<string, number>) ?? {}) };
  } catch {
    return DEFAULT_PRICES;
  }
}

/** Marks a payment as paid or failed, and switches the boost on. Idempotent: repeat calls do nothing. */
export async function settlePayment(checkoutId: string, result: { ok: boolean; receipt?: string; amount?: number; reason?: string; cancelled?: boolean }) {
  const admin = createAdminClient();
  const { data: p } = await admin.from("payments").select("id, boost_id, amount, status").eq("checkout_request_id", checkoutId).maybeSingle();
  if (!p || p.status !== "pending") return p?.status ?? null;
  if (result.ok) {
    // Never trust a callback that reports a different amount than we asked for.
    if (result.amount != null && Math.round(result.amount) < p.amount) {
      await admin.from("payments").update({ status: "failed", failure_reason: "Amount mismatch" }).eq("id", p.id);
      return "failed";
    }
    await admin.from("payments").update({ status: "paid", mpesa_receipt: result.receipt ?? null, paid_at: new Date().toISOString() }).eq("id", p.id);
    if (p.boost_id) await admin.rpc("activate_boost", { p_boost: p.boost_id });
    return "paid";
  }
  await admin.from("payments").update({ status: result.cancelled ? "cancelled" : "failed", failure_reason: result.reason?.slice(0, 200) ?? null }).eq("id", p.id);
  if (p.boost_id) await admin.from("boosts").update({ status: "failed" }).eq("id", p.boost_id);
  return result.cancelled ? "cancelled" : "failed";
}
