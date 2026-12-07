"use client";

import Link from "next/link";
import { MapPin } from "lucide-react";
import { Reveal } from "@/components/ui/Reveal";
import { useT } from "@/i18n/LocaleProvider";
import { formatKES } from "@/lib/utils";
import { appHref } from "@/config/brand";
import type { PublicListing } from "@/data/landing";
import { PinScene } from "@/components/illustrations/Scenes";

export function Featured({ listings }: { listings: PublicListing[] }) {
  const { t } = useT();
  if (listings.length === 0) return null;
  return (
    <section className="mx-auto max-w-6xl px-4 py-16">
      <Reveal><h2 className="text-3xl font-extrabold sm:text-4xl">{t("feat.title")}</h2></Reveal>
      <ul className="-mx-4 mt-6 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-4" aria-label={t("feat.title")}>
        {listings.map((l) => (
          <li key={l.id} className="w-[270px] shrink-0 snap-start">
            <Link href={appHref(`/listing/${l.id}`)} className="block overflow-hidden rounded-card border border-line bg-card shadow-soft transition-all hover:-translate-y-1 hover:shadow-lift">
              <div className="relative aspect-[4/3] bg-primary-soft">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {l.photo ? <img src={l.photo} alt={l.title} loading="lazy" className="size-full object-cover" /> : <PinScene />}
                {l.boosted && <span className="absolute left-3 top-3 rounded-full bg-accent px-3 py-1 text-xs font-extrabold">{t("feat.boosted")}</span>}
              </div>
              <div className="p-4">
                <p className="text-lg font-extrabold">{formatKES(l.pricePerPerson)} <span className="text-sm font-medium text-muted">{t("feat.perPerson")}</span></p>
                <p className="mt-1 font-semibold">{l.title}</p>
                <p className="mt-1 flex items-center gap-1 text-sm text-muted"><MapPin size={14} aria-hidden /> {l.area} · {l.houseType}</p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
