"use client";

import { useState, useTransition } from "react";
import { documentLink, verificationReview } from "../actions";

export function ReviewRow({ id }: { id: string }) {
  const [reason, setReason] = useState("");
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  const b = "min-h-11 rounded-full border border-line bg-white px-4 text-sm font-semibold disabled:opacity-50";
  return (
    <div className="mt-3 space-y-2">
      <button className={b} disabled={pending} onClick={() => start(async () => { const r = await documentLink(id); if (r.url) window.open(r.url, "_blank", "noopener"); else setMsg(r.message ?? "Could not open the document."); })}>View document</button>
      <div className="flex flex-wrap items-end gap-2">
        <div className="min-w-48 flex-1"><label htmlFor={`rs-${id}`} className="block text-xs font-bold text-muted">Reason (needed to reject)</label><input id={`rs-${id}`} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. The photo is too blurry to read" className="min-h-11 w-full rounded-xl border border-line px-3" /></div>
        <button className="min-h-11 rounded-full bg-primary-dark px-5 text-sm font-bold text-white disabled:opacity-50" disabled={pending} onClick={() => start(async () => setMsg((await verificationReview(id, true, "")).message))}>Approve</button>
        <button className={`${b} border-red-200 text-red-700`} disabled={pending} onClick={() => start(async () => setMsg((await verificationReview(id, false, reason)).message))}>Reject</button>
      </div>
      {msg && <p role="status" className="text-sm font-semibold text-primary-dark">{msg}</p>}
    </div>
  );
}
