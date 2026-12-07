"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CheckCircle2, MapPin, Rocket, Star, TrendingUp } from "lucide-react";
import { PinScene } from "@/components/illustrations/Scenes";
import { appHref } from "@/config/brand";
import { cn, formatKES } from "@/lib/utils";

type Phase = "pick" | "waiting" | "paid" | "failed";
const DAYS = [3, 7, 30] as const;
const perks = [[MapPin, "A highlighted pin on the map"], [TrendingUp, "Shown first in search results"], [Star, "A chance to be featured on the home page"]] as const;

export function BoostForm({ listing, prices, phone: initialPhone, simulate, ready }: { listing: { id: string; title: string; live: boolean; boostedUntil: string | null }; prices: Record<string, number>; phone: string; simulate: boolean; ready: boolean }) {
  const [days, setDays] = useState<(typeof DAYS)[number]>(7);
  const [phone, setPhone] = useState(initialPhone);
  const [phase, setPhase] = useState<Phase>("pick");
  const [error, setError] = useState("");
  const [paymentId, setPaymentId] = useState("");
  const [receipt, setReceipt] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const active = listing.boostedUntil && new Date(listing.boostedUntil) > new Date();

  useEffect(() => () => { if (timer.current) clearInterval(timer.current); }, []);

  function poll(id: string) {
    timer.current = setInterval(async () => {
      const r = await fetch(`/api/boost/status?payment=${id}`).then((x) => x.json()).catch(() => null);
      if (!r) return;
      if (r.status === "paid") { clearInterval(timer.current!); setReceipt(r.receipt); setPhase("paid"); }
      else if (r.status === "failed" || r.status === "cancelled" || r.expired) { clearInterval(timer.current!); setError(r.status === "cancelled" ? "The payment was cancelled on your phone." : r.expired ? "We did not get a payment in time." : "The payment did not go through."); setPhase("failed"); }
    }, 3000);
  }

  async function pay(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const res = await fetch("/api/boost/start", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ listingId: listing.id, days, phone }) });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) return setError(j.error ?? "Something went wrong. Please try again.");
    setPaymentId(j.paymentId); setPhase("waiting"); poll(j.paymentId);
  }

  async function simulateResult(approve: boolean) {
    await fetch("/api/mpesa/simulate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ paymentId, approve }) });
  }

  if (phase === "paid") return (
    <main className="mx-auto grid min-h-[80dvh] max-w-md place-items-center px-6 text-center"><div>
      <div className="mx-auto w-56"><PinScene /></div>
      <CheckCircle2 className="mx-auto mt-4 text-primary-dark" size={40} aria-hidden />
      <h1 className="mt-2 text-3xl font-extrabold">Your listing is boosted</h1>
      <p className="mt-2 text-muted">{days} days of extra visibility, starting now.{receipt ? ` M-Pesa receipt: ${receipt}.` : ""}</p>
      <Link href={appHref("/landlord")} className="mt-6 inline-flex min-h-12 items-center rounded-full bg-primary-dark px-6 font-bold text-white">Back to dashboard</Link>
    </div></main>
  );

  return (
    <main className="mx-auto max-w-lg px-5 py-8">
      <h1 className="flex items-center gap-2 text-3xl font-extrabold"><Rocket aria-hidden />Boost your listing</h1>
      <p className="mt-1 font-semibold">{listing.title}</p>
      {active && <p className="mt-2 rounded-2xl bg-primary-soft px-4 py-2 text-sm text-primary-dark">Already boosted until {new Date(listing.boostedUntil!).toLocaleDateString("en-KE", { day: "numeric", month: "short" })}. A new boost adds on top.</p>}
      <ul className="mt-4 space-y-2">{perks.map(([Icon, t]) => <li key={t} className="flex items-center gap-3"><span className="grid size-9 place-items-center rounded-full bg-primary-soft text-primary-dark"><Icon size={18} aria-hidden /></span>{t}</li>)}</ul>

      {!listing.live ? <p role="alert" className="mt-6 rounded-2xl bg-accent-soft p-4">Only live listings can be boosted. Publish this one first.</p> : (
        <form onSubmit={pay} className="mt-6 space-y-5">
          <fieldset disabled={phase === "waiting"}><legend className="text-sm font-bold">How long?</legend>
            <div className="mt-2 grid grid-cols-3 gap-3">{DAYS.map((d) => (
              <label key={d} className={cn("cursor-pointer rounded-card border-2 p-3 text-center", days === d ? "border-primary-dark bg-primary-soft" : "border-line bg-white")}>
                <input type="radio" name="days" checked={days === d} onChange={() => setDays(d)} className="sr-only" />
                <span className="block text-lg font-extrabold">{d} days</span><span className="text-sm">{formatKES(prices[String(d)])}</span>
              </label>))}</div></fieldset>
          <div><label htmlFor="mp" className="text-sm font-bold">M-Pesa number</label><input id="mp" type="tel" inputMode="tel" autoComplete="tel" placeholder="0712 345 678" value={phone} onChange={(e) => setPhone(e.target.value)} disabled={phase === "waiting"} className="mt-1.5 min-h-12 w-full rounded-2xl border border-line bg-white px-4 text-lg" /></div>
          {!ready && <p role="alert" className="rounded-2xl bg-accent-soft p-3 text-sm">Payments are not set up yet.</p>}
          {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
          {phase === "waiting"
            ? <div role="status" className="rounded-card bg-primary-soft p-4 text-center"><p className="font-bold">Check your phone</p><p className="text-sm text-muted">Enter your M-Pesa PIN to pay {formatKES(prices[String(days)])}. This page updates by itself.</p>
                {simulate && <div className="mt-3 flex justify-center gap-2"><button type="button" onClick={() => simulateResult(true)} className="min-h-11 rounded-full bg-primary-dark px-4 text-sm font-bold text-white">Simulate: paid</button><button type="button" onClick={() => simulateResult(false)} className="min-h-11 rounded-full border border-line bg-white px-4 text-sm font-bold">Simulate: cancelled</button></div>}</div>
            : <button disabled={!ready} className="min-h-12 w-full rounded-full bg-primary-dark font-bold text-white disabled:opacity-60">{phase === "failed" ? "Try again" : `Pay ${formatKES(prices[String(days)])} with M-Pesa`}</button>}
        </form>
      )}
      <p className="mt-6 text-xs text-muted">Payments are processed by M-Pesa. Boosts start as soon as payment is confirmed and are not refundable once running.</p>
      <Link href={appHref("/landlord/payments")} className="mt-2 inline-flex min-h-11 items-center text-sm font-semibold text-primary-dark underline">Payment history</Link>
    </main>
  );
}
