"use client";

import type { ReactNode } from "react";
import { Reveal } from "@/components/ui/Reveal";
import { useT } from "@/i18n/LocaleProvider";
import { ChatScene, MoveInScene, PickScene, PinScene, SearchScene, SplitScene } from "@/components/illustrations/Scenes";
import type { Key } from "@/i18n/dictionaries";

function Step({ n, title, body, art }: { n: number; title: string; body: string; art: ReactNode }) {
  return (
    <li className="rounded-card border border-line bg-card p-4 shadow-soft transition-transform hover:-translate-y-1">
      <div className="aspect-[4/3] overflow-hidden rounded-2xl">{art}</div>
      <h4 className="mt-4 flex items-center gap-2 text-lg font-bold">
        <span className="grid size-7 place-items-center rounded-full bg-primary-soft text-sm text-primary-dark">{n}</span>
        {title}
      </h4>
      <p className="mt-1 text-[15px] text-muted">{body}</p>
    </li>
  );
}

export function HowItWorks() {
  const { t } = useT();
  const rows: { head: Key; steps: [Key, Key, ReactNode][] }[] = [
    { head: "how.seekers", steps: [["how.s1", "how.s1d", <SearchScene key="a" />], ["how.s2", "how.s2d", <ChatScene key="b" />], ["how.s3", "how.s3d", <MoveInScene key="c" />]] },
    { head: "how.hosts", steps: [["how.h1", "how.h1d", <PinScene key="a" />], ["how.h2", "how.h2d", <SplitScene key="b" />], ["how.h3", "how.h3d", <PickScene key="c" />]] },
  ];
  return (
    <section id="how" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-16">
      <Reveal><h2 className="text-3xl font-extrabold sm:text-4xl">{t("how.title")}</h2></Reveal>
      {rows.map((row) => (
        <Reveal key={row.head} className="mt-10">
          <h3 className="mb-4 text-xl font-bold text-primary-dark">{t(row.head)}</h3>
          <ol className="grid gap-5 md:grid-cols-3">
            {row.steps.map(([title, body, art], i) => (
              <Step key={title} n={i + 1} title={t(title)} body={t(body)} art={art} />
            ))}
          </ol>
        </Reveal>
      ))}
    </section>
  );
}
