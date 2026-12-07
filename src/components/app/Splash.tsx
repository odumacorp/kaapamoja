"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { LogoMark } from "@/components/brand/Logo";
import { brand, appHref } from "@/config/brand";
import { createClient } from "@/lib/supabase/client";
import { supabaseConfigured } from "@/lib/supabase/env";

/** Splash: brand for a moment, then straight to the map, or onboarding for new accounts. */
export function Splash() {
  const router = useRouter();
  useEffect(() => {
    const timer = new Promise((r) => setTimeout(r, 1100));
    (async () => {
      let dest = appHref("/map");
      if (supabaseConfigured) {
        const supabase = createClient();
        const { data } = await supabase.auth.getUser();
        if (data.user) {
          const { data: p } = await supabase.from("profiles").select("onboarded").eq("id", data.user.id).maybeSingle();
          if (p && !p.onboarded) dest = appHref("/onboarding");
        }
      }
      await timer;
      router.replace(dest);
    })();
  }, [router]);

  return (
    <main className="hero-gradient grid min-h-dvh place-items-center text-center">
      <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.5 }}>
        <LogoMark size={88} className="mx-auto" />
        <h1 className="mt-5 text-4xl font-extrabold">{brand.name}</h1>
        <p className="mt-1 font-medium text-muted">by {brand.company.name}</p>
      </motion.div>
    </main>
  );
}
