import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { LookingForm } from "./LookingForm";

export const metadata: Metadata = { title: "Looking for a room" };

export default async function LookingPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/app/sign-in?next=/app/looking");
  const [{ data: post }, { data: me }] = await Promise.all([
    supabase.from("seeker_posts").select("*").eq("user_id", user.id).order("created_at", { ascending: false }).limit(1).maybeSingle(),
    supabase.from("profiles").select("budget_max, habits, bio").eq("id", user.id).single(),
  ]);
  return <LookingForm userId={user.id} post={post} defaults={me} />;
}
