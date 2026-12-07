import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { boostPrices } from "@/lib/boost";
import { mpesa } from "@/lib/mpesa";
import { BoostForm } from "./BoostForm";

export const metadata: Metadata = { title: "Boost your listing" };

export default async function BoostPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/app/sign-in?next=/app/landlord/boost/${id}`);
  const [{ data: l }, { data: me }] = await Promise.all([
    supabase.from("listings").select("id, title, status, boosted_until, owner_id").eq("id", id).maybeSingle(),
    supabase.from("profiles").select("phone").eq("id", user.id).single(),
  ]);
  if (!l || l.owner_id !== user.id) notFound();
  return <BoostForm listing={{ id: l.id, title: l.title, live: l.status === "published", boostedUntil: l.boosted_until }} prices={await boostPrices()} phone={me?.phone ?? ""} simulate={mpesa.simulate} ready={mpesa.simulate || mpesa.configured} />;
}
