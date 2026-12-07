"use client";

import { useState, useTransition, type ReactNode } from "react";
import { faqDelete, faqSave, saveContent, saveSetting, testimonialDelete, testimonialSave, type Result } from "../actions";

type Faq = { id?: string; question: string; answer: string; position: number; published: boolean };
type Tm = { id?: string; name: string; role: string; quote: string; published: boolean };
const field = "mt-1.5 min-h-12 w-full rounded-2xl border border-line bg-white px-4";
const btn = "min-h-11 rounded-full bg-primary-dark px-5 text-sm font-bold text-white disabled:opacity-60";
const ghost = "min-h-11 rounded-full border border-line bg-white px-4 text-sm font-semibold disabled:opacity-60";

function Section({ title, children, note }: { title: string; children: ReactNode; note?: string }) {
  return <section className="rounded-card border border-line bg-card p-5 shadow-soft"><h2 className="text-xl font-bold">{title}</h2>{note && <p className="text-sm text-muted">{note}</p>}<div className="mt-4 space-y-3">{children}</div></section>;
}
function useRun() {
  const [msg, setMsg] = useState<Result | null>(null);
  const [pending, start] = useTransition();
  return { msg, pending, run: (f: () => Promise<Result>) => start(async () => setMsg(await f())), Msg: () => (msg ? <p role="status" className={`text-sm font-semibold ${msg.ok ? "text-primary-dark" : "text-red-700"}`}>{msg.message}</p> : null) };
}

export function ContentForms(p: { hero: { title: string; subtitle: string }; tips: string[]; areas: string[]; allAreas: string[]; faqs: Faq[]; testimonials: Tm[]; threshold: { rooms: number; areas: number }; badges: boolean }) {
  const [hero, setHero] = useState(p.hero);
  const [tips, setTips] = useState(p.tips.join("\n"));
  const [areas, setAreas] = useState(p.areas);
  const [th, setTh] = useState(p.threshold);
  const [badges, setBadges] = useState(p.badges);
  const a = useRun(), b = useRun(), c = useRun(), d = useRun();
  return (
    <main className="max-w-3xl space-y-6">
      <h1 className="text-3xl font-extrabold">Landing page content</h1>

      <Section title="Hero text" note="Leave blank to use the default English text.">
        <div><label htmlFor="ht" className="text-sm font-bold">Headline</label><input id="ht" value={hero.title} maxLength={80} onChange={(e) => setHero({ ...hero, title: e.target.value })} className={field} /></div>
        <div><label htmlFor="hs" className="text-sm font-bold">Subheading</label><textarea id="hs" rows={2} maxLength={200} value={hero.subtitle} onChange={(e) => setHero({ ...hero, subtitle: e.target.value })} className={`${field} py-3`} /></div>
        <button className={btn} disabled={a.pending} onClick={() => a.run(() => saveContent("hero", hero))}>Save hero</button><a.Msg />
      </Section>

      <Section title="Featured areas" note="Shown as quick links under the hero search.">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Featured areas">{p.allAreas.map((x) => <button key={x} type="button" aria-pressed={areas.includes(x)} onClick={() => setAreas(areas.includes(x) ? areas.filter((y) => y !== x) : [...areas, x])} className={`min-h-11 rounded-full border px-4 text-sm font-semibold ${areas.includes(x) ? "border-primary-dark bg-primary-dark text-white" : "border-line bg-white"}`}>{x}</button>)}</div>
        <button className={btn} disabled={b.pending} onClick={() => b.run(() => saveContent("featured_areas", areas))}>Save areas</button><b.Msg />
      </Section>

      <Section title="Extra safety tips" note="One per line. They appear under the safety section.">
        <label htmlFor="st" className="sr-only">Safety tips</label><textarea id="st" rows={4} value={tips} onChange={(e) => setTips(e.target.value)} className={`${field} py-3`} />
        <button className={btn} disabled={b.pending} onClick={() => b.run(() => saveContent("safety_tips", tips.split("\n").map((t) => t.trim()).filter(Boolean).slice(0, 8)))}>Save tips</button>
      </Section>

      <Section title="Live numbers and app badges" note="Live counts show on the landing page only once they pass these minimums.">
        <div className="grid grid-cols-2 gap-3">
          <div><label htmlFor="tr" className="text-sm font-bold">Minimum active rooms</label><input id="tr" type="number" min={0} value={th.rooms} onChange={(e) => setTh({ ...th, rooms: Number(e.target.value) })} className={field} /></div>
          <div><label htmlFor="ta" className="text-sm font-bold">Minimum areas</label><input id="ta" type="number" min={0} value={th.areas} onChange={(e) => setTh({ ...th, areas: Number(e.target.value) })} className={field} /></div>
        </div>
        <label className="flex min-h-11 items-center gap-3 text-sm font-semibold"><input type="checkbox" checked={badges} onChange={(e) => setBadges(e.target.checked)} className="size-5 accent-[#1d8a79]" />Show “Coming soon” app store badges</label>
        <button className={btn} disabled={c.pending} onClick={() => c.run(async () => { const r = await saveSetting("stats_threshold", th); return r.ok ? saveSetting("show_store_badges", badges) : r; })}>Save</button><c.Msg />
      </Section>

      <FaqEditor initial={p.faqs} />
      <TestimonialEditor initial={p.testimonials} />
      <d.Msg />
    </main>
  );
}

function FaqEditor({ initial }: { initial: Faq[] }) {
  const [list, setList] = useState<Faq[]>(initial);
  const { run, pending, Msg } = useRun();
  return (
    <Section title="Questions people ask" note="When there are none here, the default questions are shown.">
      {list.map((f, i) => (
        <div key={f.id ?? `n${i}`} className="space-y-2 rounded-2xl bg-background p-3">
          <label className="sr-only" htmlFor={`fq${i}`}>Question</label><input id={`fq${i}`} placeholder="Question" value={f.question} onChange={(e) => setList(list.map((x, j) => (j === i ? { ...x, question: e.target.value } : x)))} className="min-h-11 w-full rounded-xl border border-line px-3" />
          <label className="sr-only" htmlFor={`fa${i}`}>Answer</label><textarea id={`fa${i}`} placeholder="Answer" rows={2} value={f.answer} onChange={(e) => setList(list.map((x, j) => (j === i ? { ...x, answer: e.target.value } : x)))} className="w-full rounded-xl border border-line px-3 py-2" />
          <div className="flex flex-wrap items-center gap-2"><label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={f.published} onChange={(e) => setList(list.map((x, j) => (j === i ? { ...x, published: e.target.checked } : x)))} className="size-5 accent-[#1d8a79]" />Published</label>
            <button className={ghost} disabled={pending} onClick={() => run(async () => { const r = await faqSave({ ...f, position: i }); return r; })}>Save</button>
            <button className={`${ghost} text-red-700`} disabled={pending} onClick={() => { if (f.id) run(() => faqDelete(f.id!)); setList(list.filter((_, j) => j !== i)); }}>Delete</button></div>
        </div>
      ))}
      <button className={ghost} onClick={() => setList([...list, { question: "", answer: "", position: list.length, published: true }])}>Add a question</button><Msg />
    </Section>
  );
}

function TestimonialEditor({ initial }: { initial: Tm[] }) {
  const [list, setList] = useState<Tm[]>(initial);
  const { run, pending, Msg } = useRun();
  return (
    <Section title="Testimonials" note="Only add words from real people, with their permission. The section stays hidden until at least one is published.">
      {list.map((t, i) => (
        <div key={t.id ?? `n${i}`} className="space-y-2 rounded-2xl bg-background p-3">
          <div className="grid gap-2 sm:grid-cols-2"><input aria-label="Name" placeholder="Name" value={t.name} onChange={(e) => setList(list.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} className="min-h-11 rounded-xl border border-line px-3" /><input aria-label="Role" placeholder="Role, e.g. Nurse in Kilimani" value={t.role} onChange={(e) => setList(list.map((x, j) => (j === i ? { ...x, role: e.target.value } : x)))} className="min-h-11 rounded-xl border border-line px-3" /></div>
          <textarea aria-label="Quote" placeholder="What they said" rows={2} value={t.quote} onChange={(e) => setList(list.map((x, j) => (j === i ? { ...x, quote: e.target.value } : x)))} className="w-full rounded-xl border border-line px-3 py-2" />
          <div className="flex flex-wrap items-center gap-2"><label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={t.published} onChange={(e) => setList(list.map((x, j) => (j === i ? { ...x, published: e.target.checked } : x)))} className="size-5 accent-[#1d8a79]" />Published</label>
            <button className={ghost} disabled={pending} onClick={() => run(() => testimonialSave(t))}>Save</button>
            <button className={`${ghost} text-red-700`} disabled={pending} onClick={() => { if (t.id) run(() => testimonialDelete(t.id!)); setList(list.filter((_, j) => j !== i)); }}>Delete</button></div>
        </div>
      ))}
      <button className={ghost} onClick={() => setList([...list, { name: "", role: "", quote: "", published: false }])}>Add a testimonial</button><Msg />
    </Section>
  );
}
