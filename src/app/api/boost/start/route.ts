import { NextResponse } from "next/server";
import { z } from "zod";
import { randomUUID } from "node:crypto";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { BOOST_DAYS, boostPrices } from "@/lib/boost";
import { mpesa, stkPush } from "@/lib/mpesa";
import { toE164Kenya } from "@/lib/phone";

const schema = z.object({ listingId: z.string().uuid(), days: z.union([z.literal(3), z.literal(7), z.literal(30)]), phone: z.string().min(9).max(20) });

export async function POST(req: Request) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Check the details and try again." }, { status: 400 });
  const { listingId, days, phone } = parsed.data;

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Please sign in." }, { status: 401 });

  const e164 = toE164Kenya(phone);
  if (!e164) return NextResponse.json({ error: "Enter a Kenyan M-Pesa number like 0712 345 678." }, { status: 400 });
  if (!mpesa.simulate && !mpesa.configured) return NextResponse.json({ error: "Payments are not set up yet. Please try again later." }, { status: 503 });

  // The caller must own a live listing. The price comes from settings, never from the browser.
  const { data: listing } = await supabase.from("listings").select("id, title, status").eq("id", listingId).eq("owner_id", user.id).maybeSingle();
  if (!listing || listing.status !== "published") return NextResponse.json({ error: "Only live listings can be boosted." }, { status: 400 });
  const amount = (await boostPrices())[String(days)];
  if (!BOOST_DAYS.includes(days) || !amount) return NextResponse.json({ error: "That boost is not available." }, { status: 400 });

  // One unpaid attempt at a time per listing.
  const admin = createAdminClient();
  const { data: open } = await admin.from("payments").select("id, created_at, boost_id").eq("user_id", user.id).eq("status", "pending").gt("created_at", new Date(Date.now() - 2 * 60e3).toISOString()).limit(1);
  if (open?.length) return NextResponse.json({ error: "A payment is already waiting on your phone. Finish it or wait a minute." }, { status: 429 });

  const { data: boost, error: be } = await admin.from("boosts").insert({ listing_id: listingId, days }).select("id").single();
  if (be || !boost) return NextResponse.json({ error: "Could not start the boost." }, { status: 500 });

  let checkoutId: string;
  try {
    checkoutId = mpesa.simulate ? `SIM-${randomUUID()}` : await stkPush({ phone: e164.slice(1), amount, reference: `BOOST${days}`, description: "Listing boost" });
  } catch {
    await admin.from("boosts").update({ status: "failed" }).eq("id", boost.id);
    return NextResponse.json({ error: "M-Pesa did not accept the request. Check the number and try again." }, { status: 502 });
  }
  const { data: pay, error: pe } = await admin.from("payments").insert({ user_id: user.id, boost_id: boost.id, amount, phone: e164, checkout_request_id: checkoutId, simulated: mpesa.simulate }).select("id").single();
  if (pe || !pay) return NextResponse.json({ error: "Could not record the payment." }, { status: 500 });
  return NextResponse.json({ paymentId: pay.id, amount, simulated: mpesa.simulate });
}
