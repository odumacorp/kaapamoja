"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { appHref } from "@/config/brand";

export function BecomeLandlord() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function go() {
    setBusy(true); setError("");
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return router.push(appHref("/sign-in"));
    const { error } = await supabase.from("profiles").update({ role: "landlord" }).eq("id", user.id);
    if (error) { setBusy(false); return setError("We could not set up your landlord account. Please try again."); }
    router.push(appHref("/landlord/new"));
  }
  return (
    <div>
      <button type="button" onClick={go} disabled={busy} className="min-h-12 rounded-full bg-primary-dark px-6 font-bold text-white disabled:opacity-60">{busy ? "Setting up…" : "Start as a landlord or agent"}</button>
      {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
    </div>
  );
}
