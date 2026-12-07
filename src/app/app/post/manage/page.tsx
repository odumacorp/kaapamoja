import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ManageList } from "./ManageList";

export const metadata: Metadata = { title: "My listings" };

export default async function Manage({ searchParams }: { searchParams: Promise<{ held?: string }> }) {
  const { held } = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/app/sign-in?next=/app/post/manage");
  const { data } = await supabase.from("listings_view").select("id,title,area,status,total_rent,people_total,expires_at,views").eq("owner_id", user.id).order("created_at", { ascending: false });
  return <ManageList items={data ?? []} held={held === "1"} />;
}
