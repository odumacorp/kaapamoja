import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { notifyUser } from "@/lib/chat/notify";
import { defaultFilters, toRpc, type Filters } from "@/lib/search/types";

/**
 * Daily job (see vercel.json). Needs the header  Authorization: Bearer <CRON_SECRET>.
 *  1. Expires listings past their end date.
 *  2. Reminds owners whose listing ends within 3 days.
 *  3. Alerts people whose saved searches match rooms posted in the last 24 hours.
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  const given = req.headers.get("authorization") ?? "";
  const want = `Bearer ${secret}`;
  if (!secret || given.length !== want.length || !timingSafeEqual(Buffer.from(given), Buffer.from(want))) return new NextResponse("Not found", { status: 404 });

  const db = createAdminClient();
  const { data: expired } = await db.rpc("expire_listings");

  const soon = new Date(Date.now() + 3 * 864e5).toISOString();
  const { data: due } = await db.from("listings").select("id, owner_id, title").eq("status", "published").lt("expires_at", soon).is("renewal_reminded_at", null).limit(500);
  for (const l of due ?? []) {
    await notifyUser(l.owner_id, "Your listing ends soon", `“${l.title}” expires in a few days. Open My listings to renew it.`, "/app/post/manage");
    await db.from("listings").update({ renewal_reminded_at: new Date().toISOString() }).eq("id", l.id);
  }

  let alerts = 0;
  const since = Date.now() - 864e5;
  const { data: searches } = await db.from("saved_searches").select("id, user_id, name, filters").eq("alerts", true).limit(1000);
  for (const s of searches ?? []) {
    const f = { ...defaultFilters, ...(s.filters as Partial<Filters>) };
    const { data: hits } = await db.rpc("search_listings", { ...toRpc(f, null), p_limit: 50 });
    const fresh = ((hits ?? []) as { created_at: string; owner_id: string }[]).filter((h) => new Date(h.created_at).getTime() > since && h.owner_id !== s.user_id);
    if (fresh.length) { alerts++; await notifyUser(s.user_id, "New rooms match your search", `${fresh.length} new room${fresh.length === 1 ? "" : "s"} for “${s.name}”.`, "/app/map"); }
  }
  return NextResponse.json({ expired: expired ?? 0, reminded: due?.length ?? 0, alerts });
}
