import type { Metadata } from "next";
import Link from "next/link";
import { Check } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { supabaseConfigured } from "@/lib/supabase/env";
import { LandlordScene } from "@/components/illustrations/Scenes";
import { BecomeLandlord } from "./BecomeLandlord";
import { appHref, brand } from "@/config/brand";

export const metadata: Metadata = { title: "List your property", description: `Advertise vacant units on ${brand.name} and reach people looking for a home.` };

const points = ["Pin your property and add photos", "Nearby shops, stages and roads are added for you", "Change prices any time, with a price history", "Boost a listing to reach more people", "See views, saves and messages", "Get a verified badge"];

export const dynamic = "force-dynamic";

export default async function LandlordSignup() {
  let state: "out" | "tenant" | "landlord" = "out";
  if (supabaseConfigured) {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const { data: me } = await supabase.from("profiles").select("role").eq("id", user.id).single();
      state = me?.role === "landlord" || me?.role === "admin" ? "landlord" : "tenant";
    }
  }
  return (
    <main className="mx-auto grid min-h-dvh max-w-4xl items-center gap-8 px-5 py-10 md:grid-cols-2">
      <div className="mx-auto w-full max-w-sm"><LandlordScene /></div>
      <div>
        <h1 className="text-4xl font-extrabold">List your property</h1>
        <p className="mt-2 text-muted">For landlords and agents with vacant units.</p>
        <ul className="mt-5 space-y-2">{points.map((p) => <li key={p} className="flex items-start gap-3"><span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-primary-dark text-white"><Check size={14} aria-hidden /></span>{p}</li>)}</ul>
        <div className="mt-7">
          {state === "out" && <Link href={`${appHref("/sign-in")}?next=${encodeURIComponent(appHref("/landlord/signup"))}`} className="inline-flex min-h-12 items-center rounded-full bg-primary-dark px-6 font-bold text-white">Sign in or create an account</Link>}
          {state === "tenant" && <BecomeLandlord />}
          {state === "landlord" && <Link href={appHref("/landlord")} className="inline-flex min-h-12 items-center rounded-full bg-primary-dark px-6 font-bold text-white">Go to your dashboard</Link>}
        </div>
      </div>
    </main>
  );
}
