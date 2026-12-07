"use client";

import { Check } from "lucide-react";
import { Reveal } from "@/components/ui/Reveal";
import { ButtonLink } from "@/components/ui/Button";
import { LandlordScene } from "@/components/illustrations/Scenes";
import { useT } from "@/i18n/LocaleProvider";
import { appHref } from "@/config/brand";
import type { Key } from "@/i18n/dictionaries";

const features: Key[] = ["land.f1", "land.f2", "land.f3", "land.f4", "land.f5", "land.f6", "land.f7"];

export function Landlords() {
  const { t } = useT();
  return (
    <section id="landlords" className="scroll-mt-20 bg-[#EEE9FD]/60 py-16">
      <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 md:grid-cols-2">
        <Reveal className="mx-auto w-full max-w-md"><LandlordScene /></Reveal>
        <Reveal delay={0.1}>
          <h2 className="text-3xl font-extrabold sm:text-4xl">{t("land.title")}</h2>
          <p className="mt-2 text-muted">{t("land.sub")}</p>
          <ul className="mt-5 space-y-2.5">
            {features.map((k) => (
              <li key={k} className="flex items-start gap-3">
                <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-primary-dark text-white"><Check size={14} aria-hidden /></span>
                <span>{t(k)}</span>
              </li>
            ))}
          </ul>
          <div className="mt-7"><ButtonLink href={appHref("/landlord/signup")} track="List your property">{t("land.cta")}</ButtonLink></div>
        </Reveal>
      </div>
    </section>
  );
}
