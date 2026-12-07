"use client";

import { ChevronDown } from "lucide-react";
import { Reveal } from "@/components/ui/Reveal";
import { useT } from "@/i18n/LocaleProvider";
import type { Faq as FaqItem } from "@/data/landing";

export function Faq({ items }: { items: FaqItem[] }) {
  const { t } = useT();
  return (
    <section id="faq" className="mx-auto max-w-3xl scroll-mt-20 px-4 py-16">
      <Reveal><h2 className="text-3xl font-extrabold sm:text-4xl">{t("faq.title")}</h2></Reveal>
      <div className="mt-6 space-y-3">
        {items.map((f) => (
          <details key={f.q} className="group rounded-2xl border border-line bg-card px-5 shadow-soft">
            <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 font-bold">
              {f.q}
              <ChevronDown aria-hidden className="shrink-0 transition-transform group-open:rotate-180" size={20} />
            </summary>
            <p className="pb-4 text-muted">{f.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
