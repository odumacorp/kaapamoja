"use client";

import { useState, useTransition, type ReactNode } from "react";
import type { Result } from "@/app/admin/actions";

type Action = { label: string; value: string; danger?: boolean; confirm?: string };

/** A table with checkboxes and bulk actions. The action itself runs on the server and checks permissions again. */
export function BulkTable({ columns, rows, actions, run, empty = "Nothing here." }: {
  columns: string[]; rows: { id: string; cells: ReactNode[] }[]; actions: Action[]; run: (ids: string[], action: string) => Promise<Result>; empty?: string;
}) {
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [msg, setMsg] = useState<Result | null>(null);
  const [pending, start] = useTransition();
  const all = rows.length > 0 && sel.size === rows.length;

  function go(a: Action) {
    if (a.confirm && !window.confirm(a.confirm)) return;
    start(async () => { const r = await run([...sel], a.value); setMsg(r); if (r.ok) setSel(new Set()); });
  }

  return (
    <div>
      <div className="flex min-h-12 flex-wrap items-center gap-2 py-2" role="toolbar" aria-label="Bulk actions">
        <span className="text-sm text-muted" aria-live="polite">{sel.size} selected</span>
        {actions.map((a) => (
          <button key={a.value} type="button" disabled={sel.size === 0 || pending} onClick={() => go(a)} className={`min-h-11 rounded-full border px-4 text-sm font-semibold disabled:opacity-40 ${a.danger ? "border-red-200 text-red-700" : "border-line bg-white"}`}>{a.label}</button>
        ))}
        {msg && <span role="status" className={`text-sm font-semibold ${msg.ok ? "text-primary-dark" : "text-red-700"}`}>{msg.message}</span>}
      </div>
      <div className="overflow-x-auto rounded-card border border-line bg-card">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="border-b border-line bg-background text-xs uppercase tracking-wide text-muted"><tr>
            <th className="w-12 p-3"><input type="checkbox" aria-label="Select all" checked={all} onChange={() => setSel(all ? new Set() : new Set(rows.map((r) => r.id)))} className="size-5 accent-[#1d8a79]" /></th>
            {columns.map((c) => <th key={c} className="p-3">{c}</th>)}</tr></thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={columns.length + 1} className="p-8 text-center text-muted">{empty}</td></tr>}
            {rows.map((r) => (
              <tr key={r.id} className="border-b border-line last:border-0 hover:bg-primary-soft/40">
                <td className="p-3"><input type="checkbox" aria-label="Select row" checked={sel.has(r.id)} onChange={() => setSel((s) => { const n = new Set(s); if (n.has(r.id)) n.delete(r.id); else n.add(r.id); return n; })} className="size-5 accent-[#1d8a79]" /></td>
                {r.cells.map((c, i) => <td key={i} className="p-3 align-top">{c}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
