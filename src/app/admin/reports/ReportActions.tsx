"use client";

import { useState, useTransition } from "react";
import { reportResolve } from "../actions";

export function ReportActions({ id, isListing }: { id: string; isListing: boolean }) {
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  const run = (o: "resolved" | "dismissed" | "banned", hide = false) => {
    if (o === "banned" && !window.confirm("Ban this person? Their account is suspended and live listings are hidden.")) return;
    start(async () => setMsg((await reportResolve(id, o, hide)).message));
  };
  const b = "min-h-11 rounded-full border border-line bg-white px-4 text-sm font-semibold disabled:opacity-50";
  return (
    <div className="mt-3 flex flex-wrap items-center gap-2">
      <button className={b} disabled={pending} onClick={() => run("resolved")}>Resolve</button>
      {isListing && <button className={b} disabled={pending} onClick={() => run("resolved", true)}>Resolve and hide listing</button>}
      <button className={b} disabled={pending} onClick={() => run("dismissed")}>Dismiss</button>
      <button className={`${b} border-red-200 text-red-700`} disabled={pending} onClick={() => run("banned")}>Ban user</button>
      {msg && <span role="status" className="text-sm font-semibold text-primary-dark">{msg}</span>}
    </div>
  );
}
