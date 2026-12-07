import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { settlePayment } from "@/lib/boost";
import { mpesa } from "@/lib/mpesa";

/** Development only: confirms a simulated payment. Refuses to run in production or for real payments. */
export async function POST(req: Request) {
  if (!mpesa.simulate) return NextResponse.json({ error: "not_available" }, { status: 404 });
  const parsed = z.object({ paymentId: z.string().uuid(), approve: z.boolean() }).safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "bad_request" }, { status: 400 });
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorised" }, { status: 401 });
  const { data: p } = await supabase.from("payments").select("checkout_request_id, simulated, amount").eq("id", parsed.data.paymentId).maybeSingle();
  if (!p || !p.simulated || !p.checkout_request_id) return NextResponse.json({ error: "not_found" }, { status: 404 });
  await settlePayment(p.checkout_request_id, { ok: parsed.data.approve, receipt: `SIM${Date.now().toString(36).toUpperCase()}`, amount: p.amount, reason: parsed.data.approve ? undefined : "Declined in simulation", cancelled: !parsed.data.approve });
  return NextResponse.json({ ok: true });
}
