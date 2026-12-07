"use client";

import { useMemo, useState } from "react";
import { Reveal } from "@/components/ui/Reveal";
import { ButtonLink } from "@/components/ui/Button";
import { Donut, SHARE_COLORS } from "@/components/ui/Donut";
import { useT } from "@/i18n/LocaleProvider";
import { cn, formatKES } from "@/lib/utils";
import { appHref } from "@/config/brand";

export function RentSplit() {
  const { t } = useT();
  const [total, setTotal] = useState(45000);
  const [people, setPeople] = useState(3);
  const [mode, setMode] = useState<"equal" | "room">("equal");
  const [weights, setWeights] = useState<number[]>([1.4, 1, 1, 1, 1, 1]);

  const shares = useMemo(() => {
    const w = mode === "equal" ? Array(people).fill(1) : weights.slice(0, people);
    const sum = w.reduce((a, b) => a + b, 0);
    return w.map((x) => (total * x) / sum);
  }, [total, people, mode, weights]);

  return (
    <section className="mx-auto max-w-6xl px-4 py-16">
      <Reveal>
        <h2 className="text-3xl font-extrabold sm:text-4xl">{t("split.title")}</h2>
        <p className="mt-2 text-muted">{t("split.sub")}</p>
      </Reveal>
      <Reveal delay={0.1} className="mt-8">
        <div className="grid gap-8 rounded-[24px] border border-line bg-card p-5 shadow-soft md:grid-cols-2 md:p-8">
          <div className="space-y-5">
            <div>
              <label htmlFor="rs-total" className="text-sm font-bold">{t("split.total")}</label>
              <input
                id="rs-total" type="number" inputMode="numeric" min={0} step={500}
                value={total || ""}
                onChange={(e) => setTotal(Math.max(0, Number(e.target.value)))}
                className="mt-1.5 min-h-12 w-full rounded-2xl border border-line bg-background px-4 text-lg font-bold"
              />
            </div>
            <div>
              <label htmlFor="rs-people" className="text-sm font-bold">{t("split.people")}: {people}</label>
              <input
                id="rs-people" type="range" min={2} max={6} value={people}
                onChange={(e) => setPeople(Number(e.target.value))}
                className="mt-2 h-11 w-full accent-[#1d8a79]"
              />
            </div>
            <div role="group" aria-label="Split method" className="inline-flex rounded-full border border-line bg-background p-1">
              {(["equal", "room"] as const).map((m) => (
                <button
                  key={m} type="button" aria-pressed={mode === m} onClick={() => setMode(m)}
                  className={cn("min-h-11 rounded-full px-5 text-sm font-bold", mode === m ? "bg-primary-dark text-white" : "text-muted")}
                >
                  {m === "equal" ? t("split.equal") : t("split.byRoom")}
                </button>
              ))}
            </div>
            {mode === "room" && (
              <ul className="space-y-1">
                {shares.map((_, i) => (
                  <li key={i} className="flex items-center gap-3">
                    <label htmlFor={`rs-w${i}`} className="w-24 text-sm text-muted">{t("split.weight")} {i + 1}</label>
                    <input
                      id={`rs-w${i}`} type="range" min={0.5} max={2} step={0.1} value={weights[i]}
                      onChange={(e) => setWeights((w) => w.map((x, j) => (j === i ? Number(e.target.value) : x)))}
                      className="h-11 flex-1 accent-[#1d8a79]"
                    />
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="flex flex-col items-center gap-5 sm:flex-row md:flex-col lg:flex-row">
            <div className="size-44 shrink-0"><Donut values={shares} label="Rent shares" centre="100%" /></div>
            <div className="w-full">
              <p className="text-sm font-bold text-muted">{t("split.share")}</p>
              <ul className="mt-2 space-y-1.5" aria-live="polite">
                {shares.map((s, i) => (
                  <li key={i} className="flex items-center justify-between rounded-xl bg-background px-3 py-2 text-sm">
                    <span className="flex items-center gap-2 font-semibold">
                      <span aria-hidden className="size-3 rounded-full" style={{ background: SHARE_COLORS[i] }} />
                      {t("split.person")} {i + 1}
                    </span>
                    <span className="font-extrabold">{formatKES(s)}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
        <div className="mt-6"><ButtonLink href={appHref("/post")} variant="accent" track="Post your room (calculator)">{t("split.cta")}</ButtonLink></div>
      </Reveal>
    </section>
  );
}
