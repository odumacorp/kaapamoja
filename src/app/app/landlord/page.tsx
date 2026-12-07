import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Dashboard } from "./Dashboard";

export const metadata: Metadata = { title: "Landlord dashboard" };

export default async function LandlordHome() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/app/sign-in?next=/app/landlord");
  const { data: me } = await supabase.from("profiles").select("role, landlord_verified, first_name").eq("id", user.id).single();
  if (me?.role !== "landlord" && me?.role !== "admin") redirect("/app/landlord/signup");

  const [{ data: props }, { data: units }, { data: stats }, { data: verif }] = await Promise.all([
    supabase.from("properties").select("id, name, area").eq("owner_id", user.id).order("created_at", { ascending: false }),
    supabase.from("listings_view").select("id, property_id, title, house, status, total_rent, units_vacant, sharing_allowed, people_total, boosted_until").eq("owner_id", user.id).eq("type", "landlord_unit").order("created_at", { ascending: false }),
    supabase.rpc("landlord_stats"),
    supabase.from("verifications").select("status, reason, kind").eq("user_id", user.id).order("created_at", { ascending: false }).limit(1).maybeSingle(),
  ]);
  const { data: chats } = await supabase.rpc("conversation_list");
  const { data: priceDrops } = await supabase.from("price_history").select("listing_id, old_price, new_price, changed_at").in("listing_id", (units ?? []).map((u) => u.id)).order("changed_at", { ascending: false }).limit(200);

  return <Dashboard verified={Boolean(me?.landlord_verified)} verification={verif} properties={props ?? []} units={units ?? []} stats={stats ?? []} unread={(chats ?? []).reduce((a: number, c: { unread: number }) => a + c.unread, 0)} history={priceDrops ?? []} />;
}
