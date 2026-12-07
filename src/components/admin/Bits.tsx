import Link from "next/link";
import type { ReactNode } from "react";

export const PAGE_SIZE = 20;

export function Badge({ children, tone = "grey" }: { children: ReactNode; tone?: "grey" | "green" | "red" | "peach" }) {
  const c = { grey: "bg-line", green: "bg-primary-soft text-primary-dark", red: "bg-red-50 text-red-700", peach: "bg-accent-soft" }[tone];
  return <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-extrabold ${c}`}>{children}</span>;
}

/** Search and filter bar. It is a plain GET form, so every view has a shareable URL. */
export function Filters({ q, selects }: { q?: string; selects?: { name: string; label: string; value?: string; options: [string, string][] }[] }) {
  return (
    <form className="flex flex-wrap items-end gap-2" role="search">
      <div><label htmlFor="q" className="block text-xs font-bold text-muted">Search</label><input id="q" name="q" defaultValue={q} className="min-h-11 rounded-xl border border-line bg-white px-3" /></div>
      {selects?.map((s) => (
        <div key={s.name}><label htmlFor={s.name} className="block text-xs font-bold text-muted">{s.label}</label>
          <select id={s.name} name={s.name} defaultValue={s.value ?? ""} className="min-h-11 rounded-xl border border-line bg-white px-3"><option value="">All</option>{s.options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
      ))}
      <button className="min-h-11 rounded-full bg-primary-dark px-5 text-sm font-bold text-white">Apply</button>
    </form>
  );
}

export function Pager({ page, total, params, base }: { page: number; total: number; params: Record<string, string | undefined>; base: string }) {
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const href = (p: number) => { const u = new URLSearchParams(Object.entries(params).filter(([, v]) => v) as [string, string][]); u.set("page", String(p)); return `${base}?${u}`; };
  const b = "inline-flex min-h-11 items-center rounded-full border border-line bg-white px-4 text-sm font-semibold";
  return (
    <nav aria-label="Pages" className="mt-4 flex items-center justify-between">
      <p className="text-sm text-muted">{total} result{total === 1 ? "" : "s"} · page {page} of {pages}</p>
      <div className="flex gap-2">{page > 1 && <Link href={href(page - 1)} className={b}>Previous</Link>}{page < pages && <Link href={href(page + 1)} className={b}>Next</Link>}</div>
    </nav>
  );
}

export const pageOf = (v: string | undefined) => Math.max(1, parseInt(v ?? "1", 10) || 1);
export const range = (page: number) => [(page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1] as const;
export const safe = (q: string | undefined) => (q ?? "").replace(/[%,()*\\]/g, " ").trim().slice(0, 60);
