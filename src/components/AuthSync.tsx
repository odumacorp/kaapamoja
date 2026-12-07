"use client";

import { useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { supabaseConfigured } from "@/lib/supabase/env";

/** Keeps the public-page "signed in" marker cookie in step with the real session. */
export function AuthSync() {
  useEffect(() => {
    if (!supabaseConfigured) return;
    const supabase = createClient();
    const set = (on: boolean) => {
      document.cookie = `kp-signed-in=${on ? "1" : ""}; path=/; max-age=${on ? 2592000 : 0}; samesite=lax`;
    };
    supabase.auth.getSession().then(({ data }) => set(Boolean(data.session)));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => set(Boolean(s)));
    return () => data.subscription.unsubscribe();
  }, []);
  return null;
}
