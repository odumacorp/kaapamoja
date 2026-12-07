"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { ChatScene } from "@/components/illustrations/Scenes";
import { appHref } from "@/config/brand";

const REASONS: Record<string, string> = {
  verified_only: "This host only talks to verified people. Verify your phone number in your profile to message them.",
  students_only: "This host is looking for students. Add your campus to your profile to message them.",
  professionals_only: "This host is looking for working professionals. Add your occupation to your profile to message them.",
  listing_unavailable: "This listing is no longer available.",
  invalid_target: "You cannot message yourself.",
};

/** Opens (or creates) the conversation for a listing or a person, then goes to it. */
export function StartChat() {
  const router = useRouter();
  const p = useSearchParams();
  const [error, setError] = useState("");

  useEffect(() => {
    const listing = p.get("listing");
    const user = p.get("user");
    const viewing = p.get("viewing") === "1";
    (async () => {
      const { data, error } = await createClient().rpc("start_conversation", { p_listing: listing, p_other: user });
      if (error || !data) {
        const key = Object.keys(REASONS).find((k) => error?.message.includes(k));
        return setError(key ? REASONS[key] : "We could not start the chat. Please try again.");
      }
      router.replace(`${appHref(`/chats/${data}`)}${viewing ? "?viewing=1" : ""}`);
    })();
  }, [p, router]);

  return (
    <main className="mx-auto grid min-h-[70dvh] max-w-md place-items-center px-6 text-center">
      <div>
        <div className="mx-auto w-52"><ChatScene /></div>
        {error ? (<><p role="alert" className="mt-4 font-semibold">{error}</p><Link href={appHref("/profile")} className="mt-4 inline-flex min-h-12 items-center rounded-full bg-primary-dark px-6 font-bold text-white">Go to profile</Link></>) : <p className="mt-4 text-muted" role="status">Opening your chat…</p>}
      </div>
    </main>
  );
}
