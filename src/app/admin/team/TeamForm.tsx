"use client";

import { useState, useTransition } from "react";
import { PERMISSIONS } from "@/lib/admin-permissions";
import { addStaff, removeStaff } from "../actions";

export function RemoveButton({ id }: { id: string }) {
  const [pending, start] = useTransition();
  return <button disabled={pending} onClick={() => window.confirm("Remove this person's access?") && start(async () => { await removeStaff(id); })} className="min-h-11 rounded-full border border-red-200 px-4 text-sm font-semibold text-red-700 disabled:opacity-50">Remove access</button>;
}

export function TeamForm() {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"admin" | "moderator">("moderator");
  const [perms, setPerms] = useState<string[]>(["reports", "listings"]);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  return (
    <form className="mt-8 space-y-4 rounded-card border border-line bg-card p-5" onSubmit={(e) => { e.preventDefault(); start(async () => { const r = await addStaff(email, role, perms); setMsg({ ok: r.ok, text: r.message }); if (r.ok) setEmail(""); }); }}>
      <h2 className="text-xl font-bold">Add someone</h2>
      <div><label htmlFor="se" className="text-sm font-bold">Their email (they must already have an account)</label><input id="se" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1.5 min-h-12 w-full rounded-2xl border border-line px-4" /></div>
      <fieldset><legend className="text-sm font-bold">Role</legend><div className="mt-1.5 flex gap-2">{(["moderator", "admin"] as const).map((r) => <label key={r} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-line px-4"><input type="radio" name="role" checked={role === r} onChange={() => setRole(r)} className="accent-[#1d8a79]" />{r === "admin" ? "Admin (everything)" : "Moderator (chosen areas)"}</label>)}</div></fieldset>
      {role === "moderator" && <fieldset><legend className="text-sm font-bold">What can they manage?</legend><div className="mt-1.5 grid gap-1 sm:grid-cols-2">{PERMISSIONS.filter((p) => p[0] !== "team").map(([k, l]) => <label key={k} className="flex min-h-11 items-center gap-2"><input type="checkbox" checked={perms.includes(k)} onChange={() => setPerms(perms.includes(k) ? perms.filter((x) => x !== k) : [...perms, k])} className="size-5 accent-[#1d8a79]" />{l}</label>)}</div></fieldset>}
      <button disabled={pending} className="min-h-12 rounded-full bg-primary-dark px-6 font-bold text-white disabled:opacity-60">Give access</button>
      {msg && <p role="status" className={msg.ok ? "text-sm font-semibold text-primary-dark" : "text-sm text-red-700"}>{msg.text}</p>}
    </form>
  );
}
