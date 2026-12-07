import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { VerifyForm } from "./VerifyForm";

export const metadata: Metadata = { title: "Get verified" };

export default async function VerifyPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/app/sign-in?next=/app/landlord/verify");
  const [{ data: me }, { data: list }] = await Promise.all([
    supabase.from("profiles").select("landlord_verified, id_verified").eq("id", user.id).single(),
    supabase.from("verifications").select("id, kind, status, reason, created_at").eq("user_id", user.id).order("created_at", { ascending: false }),
  ]);
  return <VerifyForm uid={user.id} verified={Boolean(me?.landlord_verified)} items={list ?? []} />;
}
