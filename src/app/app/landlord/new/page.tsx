import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { PropertyWizard } from "@/components/landlord/PropertyWizard";

export const metadata: Metadata = { title: "Add a property" };

export default async function NewProperty() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/app/sign-in?next=/app/landlord/new");
  const { data: me } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  if (me?.role !== "landlord" && me?.role !== "admin") redirect("/app/landlord/signup");
  return <PropertyWizard uid={user.id} />;
}
