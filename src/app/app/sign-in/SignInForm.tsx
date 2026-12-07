"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Logo } from "@/components/brand/Logo";
import { SearchScene } from "@/components/illustrations/Scenes";
import { createClient } from "@/lib/supabase/client";
import { supabaseConfigured } from "@/lib/supabase/env";
import { emailSignInSchema, phoneSchema } from "@/lib/phone";
import { cn } from "@/lib/utils";
import { appHref } from "@/config/brand";

type Method = "phone" | "email";
const field = "mt-1.5 min-h-12 w-full rounded-2xl border border-line bg-white px-4 text-base";
const primary = "min-h-12 w-full rounded-full bg-primary-dark px-6 font-bold text-white hover:bg-[#17705f] disabled:opacity-60";

export function SignInForm() {
  const router = useRouter();
  const params = useSearchParams();
  const rawNext = params.get("next") ?? appHref("/map");
  const next = rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : appHref("/map");

  const [method, setMethod] = useState<Method>("phone");
  const [mode, setMode] = useState<"in" | "up">("in");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  if (!supabaseConfigured) {
    return (
      <main className="mx-auto grid min-h-dvh max-w-md place-items-center px-6 text-center">
        <div>
          <Logo showCompany className="justify-center" />
          <p className="mt-6 text-muted">Sign-in is not set up yet. Add the Supabase keys to <code>.env.local</code> and restart.</p>
        </div>
      </main>
    );
  }

  const supabase = createClient();
  const fail = (text: string) => setMsg({ ok: false, text });

  async function afterSignIn() {
    const { data } = await supabase.auth.getUser();
    const { data: p } = data.user
      ? await supabase.from("profiles").select("onboarded").eq("id", data.user.id).maybeSingle()
      : { data: null };
    router.replace(p && !p.onboarded ? `${appHref("/onboarding")}?next=${encodeURIComponent(next)}` : next);
    router.refresh();
  }

  async function sendCode(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    const parsed = phoneSchema.safeParse(phone);
    if (!parsed.success) return fail(parsed.error.issues[0].message);
    setBusy(true);
    const { error } = await supabase.auth.signInWithOtp({ phone: parsed.data });
    setBusy(false);
    if (error) return fail("We could not send the code. Check the number and try again.");
    setCodeSent(true);
    setMsg({ ok: true, text: `Code sent to ${parsed.data}.` });
  }

  async function verifyCode(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    const parsed = phoneSchema.safeParse(phone);
    if (!parsed.success) return fail(parsed.error.issues[0].message);
    setBusy(true);
    const { error } = await supabase.auth.verifyOtp({ phone: parsed.data, token: code.trim(), type: "sms" });
    setBusy(false);
    if (error) return fail("That code did not work. Check it and try again.");
    await afterSignIn();
  }

  async function emailSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    const parsed = emailSignInSchema.safeParse({ email, password });
    if (!parsed.success) return fail(parsed.error.issues[0].message);
    setBusy(true);
    if (mode === "in") {
      const { error } = await supabase.auth.signInWithPassword(parsed.data);
      setBusy(false);
      if (error) return fail("Email or password is not right.");
      await afterSignIn();
    } else {
      const { data, error } = await supabase.auth.signUp({
        ...parsed.data,
        options: { emailRedirectTo: `${location.origin}/app/auth/callback?next=${encodeURIComponent(next)}` },
      });
      setBusy(false);
      if (error) return fail(error.message);
      if (data.session) return afterSignIn();
      setMsg({ ok: true, text: "Check your email for a link to confirm your account." });
    }
  }

  async function google() {
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${location.origin}/app/auth/callback?next=${encodeURIComponent(next)}` },
    });
  }

  return (
    <main className="mx-auto min-h-dvh max-w-md px-6 py-10">
      <Logo showCompany />
      <div className="mx-auto mt-6 w-56"><SearchScene /></div>
      <h1 className="mt-6 text-3xl font-extrabold">{mode === "in" ? "Welcome back" : "Create your account"}</h1>
      <p className="mt-1 text-muted">Use your phone number or your email.</p>

      <div role="tablist" aria-label="Sign-in method" className="mt-6 grid grid-cols-2 rounded-full border border-line bg-white p-1">
        {(["phone", "email"] as const).map((m) => (
          <button
            key={m} role="tab" aria-selected={method === m} type="button"
            onClick={() => { setMethod(m); setMsg(null); }}
            className={cn("min-h-11 rounded-full text-sm font-bold", method === m ? "bg-primary-dark text-white" : "text-muted")}
          >
            {m === "phone" ? "Phone" : "Email"}
          </button>
        ))}
      </div>

      {method === "phone" ? (
        <form onSubmit={codeSent ? verifyCode : sendCode} className="mt-5 space-y-4" noValidate>
          <div>
            <label htmlFor="phone" className="text-sm font-bold">Phone number</label>
            <div className="flex items-center gap-2">
              <span className={cn(field, "flex w-20 shrink-0 items-center justify-center font-semibold")} aria-hidden>+254</span>
              <input id="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="712 345 678" value={phone} onChange={(e) => setPhone(e.target.value)} className={field} />
            </div>
          </div>
          {codeSent && (
            <div>
              <label htmlFor="otp" className="text-sm font-bold">6-digit code</label>
              <input id="otp" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(e) => setCode(e.target.value)} className={field} />
            </div>
          )}
          <button disabled={busy} className={primary}>{codeSent ? "Verify and continue" : "Send code"}</button>
        </form>
      ) : (
        <form onSubmit={emailSubmit} className="mt-5 space-y-4" noValidate>
          <div>
            <label htmlFor="email" className="text-sm font-bold">Email</label>
            <input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={field} />
          </div>
          <div>
            <label htmlFor="password" className="text-sm font-bold">Password</label>
            <input id="password" type="password" autoComplete={mode === "in" ? "current-password" : "new-password"} value={password} onChange={(e) => setPassword(e.target.value)} className={field} />
          </div>
          <button disabled={busy} className={primary}>{mode === "in" ? "Sign in" : "Create account"}</button>
          <button type="button" onClick={() => setMode(mode === "in" ? "up" : "in")} className="min-h-11 w-full text-sm font-semibold text-primary-dark">
            {mode === "in" ? "New here? Create an account" : "Already have an account? Sign in"}
          </button>
        </form>
      )}

      {process.env.NEXT_PUBLIC_GOOGLE_AUTH === "true" && (
        <button type="button" onClick={google} className="mt-4 min-h-12 w-full rounded-full border border-line bg-white font-bold">Continue with Google</button>
      )}

      {msg && <p role="status" className={cn("mt-4 rounded-2xl px-4 py-3 text-sm", msg.ok ? "bg-primary-soft text-primary-dark" : "bg-red-50 text-red-700")}>{msg.text}</p>}
      <p className="mt-8 text-center text-xs text-muted">By continuing you agree to the <a className="underline" href="/terms">Terms</a> and <a className="underline" href="/privacy">Privacy Policy</a>.</p>
    </main>
  );
}
