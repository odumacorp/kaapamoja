"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Calendar, Flag, Link2, MessageCircle, Share2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { supabaseConfigured } from "@/lib/supabase/env";
import { appHref } from "@/config/brand";

const REASONS = ["Scam or asks for money first", "Fake or misleading", "Wrong price or details", "Offensive content", "Other"];
const btn = "inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-5 font-bold";

export function ViewCounter({ id }: { id: string }) {
  useEffect(() => {
    if (supabaseConfigured && !sessionStorage.getItem(`v-${id}`)) {
      sessionStorage.setItem(`v-${id}`, "1");
      createClient().rpc("increment_listing_views", { lid: id }).then(() => {});
    }
  }, [id]);
  return null;
}

export function ContactButtons({ id, isOwner }: { id: string; isOwner: boolean }) {
  if (isOwner) return <Link href={`${appHref("/post")}?edit=${id}`} className={`${btn} border border-line bg-white`}>Edit your listing</Link>;
  return (
    <div className="flex flex-wrap gap-3">
      <Link href={`${appHref("/chats/new")}?listing=${id}`} className={`${btn} bg-primary-dark text-white hover:bg-[#17705f]`}><MessageCircle size={18} aria-hidden />Message host</Link>
      <Link href={`${appHref("/chats/new")}?listing=${id}&viewing=1`} className={`${btn} border border-line bg-white hover:bg-primary-soft`}><Calendar size={18} aria-hidden />Request viewing</Link>
    </div>
  );
}

export function ShareButtons({ title, id }: { title: string; id: string }) {
  const [copied, setCopied] = useState(false);
  const url = () => `${location.origin}${appHref(`/listing/${id}`)}`;
  const wa = () => window.open(`https://wa.me/?text=${encodeURIComponent(`${title} on Kaa Pamoja: ${url()}`)}`, "_blank", "noopener");
  const copy = async () => { await navigator.clipboard.writeText(url()); setCopied(true); setTimeout(() => setCopied(false), 2000); };
  const b = "inline-flex min-h-11 items-center gap-2 rounded-full border border-line bg-white px-4 text-sm font-semibold hover:bg-primary-soft";
  return (
    <div className="flex flex-wrap gap-2">
      <button type="button" onClick={wa} className={b}><Share2 size={16} aria-hidden />WhatsApp</button>
      <button type="button" onClick={copy} className={b}><Link2 size={16} aria-hidden />{copied ? "Link copied" : "Copy link"}</button>
    </div>
  );
}

export function ReportButton({ id }: { id: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState(REASONS[0]);
  const [details, setDetails] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const supabase = createClient();
    const { data } = await supabase.auth.getUser();
    if (!data.user) { router.push(`${appHref("/sign-in")}?next=${encodeURIComponent(location.pathname)}`); return; }
    setState("sending");
    const { error } = await supabase.from("reports").insert({ reporter_id: data.user.id, target_type: "listing", target_id: id, reason, details: details || null });
    setState(error ? "error" : "done");
  }

  return (
    <div>
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-muted hover:text-foreground"><Flag size={16} aria-hidden />Report this listing</button>
      {open && (state === "done"
        ? <p role="status" className="mt-2 rounded-2xl bg-primary-soft px-4 py-3 text-sm text-primary-dark">Thank you. Our team will look at it.</p>
        : <form onSubmit={send} className="mt-2 space-y-3 rounded-card border border-line bg-white p-4">
            <label htmlFor="rr" className="text-sm font-bold">What is wrong?</label>
            <select id="rr" value={reason} onChange={(e) => setReason(e.target.value)} className="min-h-12 w-full rounded-2xl border border-line bg-white px-3">{REASONS.map((r) => <option key={r}>{r}</option>)}</select>
            <label htmlFor="rd" className="text-sm font-bold">Details (optional)</label>
            <textarea id="rd" rows={3} value={details} onChange={(e) => setDetails(e.target.value)} className="w-full rounded-2xl border border-line px-3 py-2" />
            {state === "error" && <p role="alert" className="text-sm text-red-700">We could not send that. Please try again.</p>}
            <button disabled={state === "sending"} className="min-h-12 rounded-full bg-foreground px-6 font-bold text-white disabled:opacity-60">Send report</button>
          </form>)}
    </div>
  );
}
