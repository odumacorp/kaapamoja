"use client";

import Link from "next/link";
import { useState } from "react";
import { BadgeCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { appHref } from "@/config/brand";
import { cn } from "@/lib/utils";

type Item = { id: string; kind: string; status: string; reason: string | null; created_at: string };
const MAX = 8 * 1024 * 1024;
const OK = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
const LABEL = { id: "National ID or passport", business: "Business registration or agency licence" } as const;

export function VerifyForm({ uid, verified, items: initial }: { uid: string; verified: boolean; items: Item[] }) {
  const [items, setItems] = useState(initial);
  const [kind, setKind] = useState<"id" | "business">("id");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const pending = items.some((i) => i.status === "pending");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!file) return setError("Choose a photo or PDF of your document.");
    if (!OK.includes(file.type)) return setError("Use a JPG, PNG, WebP or PDF file.");
    if (file.size > MAX) return setError("That file is too large. Keep it under 8 MB.");
    setBusy(true);
    const supabase = createClient();
    const ext = file.type === "application/pdf" ? "pdf" : file.type.split("/")[1];
    const path = `${uid}/${crypto.randomUUID()}.${ext}`;
    const up = await supabase.storage.from("verification-docs").upload(path, file, { contentType: file.type });
    if (up.error) { setBusy(false); return setError("The upload failed. Please try again."); }
    const { data, error: err } = await supabase.from("verifications").insert({ user_id: uid, kind, document_path: path }).select("id, kind, status, reason, created_at").single();
    setBusy(false);
    if (err || !data) return setError("We could not submit your documents. Please try again.");
    setItems([data, ...items]); setFile(null);
  }

  return (
    <main className="mx-auto max-w-xl px-5 py-8">
      <h1 className="flex items-center gap-2 text-3xl font-extrabold">Get verified {verified && <BadgeCheck className="text-primary-dark" aria-label="Verified" />}</h1>
      <p className="mt-2 text-muted">A verified badge shows tenants you are who you say you are. Our team reviews every document. Only you and our review team can see them, and we do not show them to anyone else.</p>
      {verified ? <p role="status" className="mt-6 rounded-2xl bg-primary-soft p-4 font-semibold text-primary-dark">You are verified. Your badge shows on all your listings.</p> : (
        <form onSubmit={submit} className="mt-6 space-y-5">
          <fieldset><legend className="text-sm font-bold">Document type</legend>
            {(Object.keys(LABEL) as (keyof typeof LABEL)[]).map((k) => (
              <label key={k} className="mt-2 flex min-h-12 cursor-pointer items-center gap-3 rounded-2xl border border-line bg-white p-3"><input type="radio" name="kind" checked={kind === k} onChange={() => setKind(k)} className="size-5 accent-[#1d8a79]" />{LABEL[k]}</label>
            ))}</fieldset>
          <div><label htmlFor="doc" className="text-sm font-bold">Photo or PDF of the document</label><input id="doc" type="file" accept={OK.join(",")} onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="mt-1.5 block min-h-12 w-full rounded-2xl border border-line bg-white p-3 text-sm" /></div>
          {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
          <button disabled={busy || pending} className="min-h-12 w-full rounded-full bg-primary-dark font-bold text-white disabled:opacity-60">{busy ? "Uploading…" : pending ? "Waiting for review" : "Submit for review"}</button>
        </form>
      )}
      {items.length > 0 && (
        <section className="mt-8"><h2 className="text-xl font-bold">Your submissions</h2>
          <ul className="mt-3 space-y-2">{items.map((i) => <li key={i.id} className="rounded-2xl border border-line bg-card p-4"><div className="flex justify-between gap-2"><span className="font-semibold">{LABEL[i.kind as keyof typeof LABEL]}</span><span className={cn("rounded-full px-3 py-1 text-xs font-extrabold", i.status === "approved" ? "bg-primary-soft text-primary-dark" : i.status === "rejected" ? "bg-red-50 text-red-700" : "bg-line")}>{i.status === "pending" ? "In review" : i.status}</span></div>{i.reason && <p className="mt-1 text-sm text-muted">{i.reason}</p>}</li>)}</ul></section>
      )}
      <Link href={appHref("/landlord")} className="mt-8 inline-flex min-h-11 items-center text-sm font-semibold text-primary-dark underline">Back to dashboard</Link>
    </main>
  );
}
