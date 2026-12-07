import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { settlePayment } from "@/lib/boost";
import { mpesa, stkQuery } from "@/lib/mpesa";

/** Polled by the boost screen. If the callback is late, asks Safaricom directly. */
export async function GET(req: Request) {
  const id = new URL(req.url).searchParams.get("payment") ?? "";
  if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ error: "bad_request" }, { status: 400 });
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorised" }, { status: 401 });

  const { data: p } = await supabase.from("payments").select("id, status, mpesa_receipt, amount, created_at, checkout_request_id, simulated, failure_reason").eq("id", id).maybeSingle();
  if (!p) return NextResponse.json({ error: "not_found" }, { status: 404 });

  let status = p.status;
  let receipt = p.mpesa_receipt;
  if (status === "pending" && !p.simulated && !mpesa.simulate && p.checkout_request_id && Date.now() - new Date(p.created_at).getTime() > 15_000) {
    try {
      const q = await stkQuery(p.checkout_request_id);
      if (q.done) {
        status = (await settlePayment(p.checkout_request_id, { ok: q.ok, reason: q.reason, cancelled: /cancel/i.test(q.reason ?? "") })) ?? status;
        if (status === "paid") receipt = (await createAdminClient().from("payments").select("mpesa_receipt").eq("id", id).single()).data?.mpesa_receipt ?? null;
      }
    } catch { /* keep waiting; the callback may still arrive */ }
  }
  return NextResponse.json({ status, receipt, amount: p.amount, reason: p.failure_reason, expired: status === "pending" && Date.now() - new Date(p.created_at).getTime() > 120_000 });
}
