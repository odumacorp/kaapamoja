"use client";

import Link from "next/link";
import { Reveal } from "@/components/ui/Reveal";
import { ButtonLink } from "@/components/ui/Button";
import { useT } from "@/i18n/LocaleProvider";
import { formatKESShort } from "@/lib/utils";
import { appHref } from "@/config/brand";
import type { PublicListing } from "@/data/landing";

/** Lightweight, non-interactive map snapshot: real listing coordinates projected onto a stylised base. */
export function MapPreview({ listings }: { listings: PublicListing[] }) {
  const { t } = useT();
  const lats = listings.map((l) => l.lat);
  const lngs = listings.map((l) => l.lng);
  const minLat = Math.min(...lats), maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs), maxLng = Math.max(...lngs);
  const pos = (l: PublicListing) => ({
    left: `${8 + ((l.lng - minLng) / (maxLng - minLng || 1)) * 80}%`,
    top: `${10 + (1 - (l.lat - minLat) / (maxLat - minLat || 1)) * 76}%`,
  });

  return (
    <section className="bg-primary-soft/50 py-16">
      <div className="mx-auto max-w-6xl px-4">
        <Reveal>
          <h2 className="text-3xl font-extrabold sm:text-4xl">{t("map.title")}</h2>
          <p className="mt-2 text-muted">{t("map.sub")}</p>
        </Reveal>
        <Reveal delay={0.1} className="mt-6">
          <div className="relative h-[340px] overflow-hidden rounded-[24px] border border-line bg-[#f1f5ef] shadow-soft sm:h-[420px]" role="img" aria-label="Map preview of active rooms">
            <svg aria-hidden viewBox="0 0 400 300" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
              <rect width="400" height="300" fill="#eef3ea" />
              <path d="M0 210c60-30 120 10 200-20s140-60 200-30v140H0z" fill="#d9ecf7" />
              <ellipse cx="90" cy="80" rx="50" ry="30" fill="#d4ebd0" />
              <ellipse cx="300" cy="90" rx="40" ry="26" fill="#d4ebd0" />
              <path d="M-10 120 420 60M120-10 220 310M300-10 260 310" stroke="#fff" strokeWidth="9" fill="none" />
              <path d="M-10 190 420 150" stroke="#fff" strokeWidth="5" fill="none" />
            </svg>
            {listings.map((l) => (
              <Link
                key={l.id}
                href={appHref(`/listing/${l.id}`)}
                style={pos(l)}
                className={`absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-extrabold shadow-soft transition-transform hover:z-10 hover:scale-110 ${
                  l.boosted ? "bg-accent text-foreground" : "bg-white text-foreground"
                }`}
              >
                {formatKESShort(l.pricePerPerson)}
              </Link>
            ))}
            {listings.length === 0 && <p className="absolute inset-0 grid place-items-center text-muted">{t("map.empty")}</p>}
          </div>
        </Reveal>
        <div className="mt-6"><ButtonLink href={appHref("/map")} track="Explore the map">{t("map.btn")}</ButtonLink></div>
      </div>
    </section>
  );
}
