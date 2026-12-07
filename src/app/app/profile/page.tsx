import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ProfileEditor } from "./ProfileEditor";

export const metadata: Metadata = { title: "Profile" };

export default async function ProfilePage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/app/sign-in?next=/app/profile");
  const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).single();
  if (profile && !profile.onboarded) redirect("/app/onboarding");
  return <ProfileEditor profile={profile} email={user.email ?? null} />;
}
