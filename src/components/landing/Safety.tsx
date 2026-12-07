"use client";

import { BadgeCheck, CircleSlash, Flag, MapPinned } from "lucide-react";
import { Reveal } from "@/components/ui/Reveal";
import { useT } from "@/i18n/LocaleProvider";
import type { Key } from "@/i18n/dictionaries";

const items: { icon: typeof BadgeCheck; t: Key; d: Key }[] = [
  { icon: BadgeCheck, t: "safe.1", d: "safe.1d" },
  { icon: MapPinned, t: "safe.2", d: "safe.2d" },
  { icon: Flag, t: "safe.3", d: "safe.3d" },
  { icon: CircleSlash, t: "safe.4", d: "safe.4d" },
];

export function Safety({ extraTips = [] }: { extraTips?: string[] }) {
  const { t } = useT();
  return (
    <section id="safety" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-16">
      <Reveal>
        <h2 className="text-3xl font-extrabold sm:text-4xl">{t("safe.title")}</h2>
        <p className="mt-2 max-w-2xl text-muted">{t("safe.sub")}</p>
      </Reveal>
      <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {items.map(({ icon: Icon, t: title, d }, i) => (
          <Reveal key={title} delay={i * 0.06}>
            <li className="h-full list-none rounded-card border border-line bg-card p-5 shadow-soft">
              <span className="grid size-11 place-items-center rounded-2xl bg-primary-soft text-primary-dark"><Icon size={22} aria-hidden /></span>
              <h3 className="mt-3 text-lg font-bold">{t(title)}</h3>
              <p className="mt-1 text-[15px] text-muted">{t(d)}</p>
            </li>
          </Reveal>
        ))}
      </ul>
      {extraTips.length > 0 && <ul className="mt-6 list-disc space-y-1 pl-6 text-muted">{extraTips.map((x) => <li key={x}>{x}</li>)}</ul>}
    </section>
  );
}
