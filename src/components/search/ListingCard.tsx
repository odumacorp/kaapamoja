"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Heart, MapPin, BadgeCheck } from "lucide-react";
import { PinScene } from "@/components/illustrations/Scenes";
import { HOUSE_LABEL } from "@/lib/listing/types";
import type { Result } from "@/lib/search/types";
import { cn, formatKES } from "@/lib/utils";
import { appHref } from "@/config/brand";

export function ListingCard({
  l, match, saved, onSave, selected, onHover, layout = "row",
}: {
  l: Result; match: { score: number; reasons: string[] } | null; saved: boolean; onSave: (id: string) => void;
  selected?: boolean; onHover?: (id: string | null) => void; layout?: "row" | "tile";
}) {
  return (
    <motion.article
      whileHover={{ y: -3 }}
      onMouseEnter={() => onHover?.(l.id)} onMouseLeave={() => onHover?.(null)}
      className={cn("relative overflow-hidden rounded-card border bg-card shadow-soft transition-shadow hover:shadow-lift", selected ? "border-primary-dark" : "border-line", layout === "tile" ? "flex w-[300px] shrink-0 snap-center" : "flex")}
    >
      <Link href={appHref(`/listing/${l.id}`)} className="flex min-w-0 flex-1" aria-label={`${l.title}, ${formatKES(l.price_from)} per person`}>
        <div className="relative w-28 shrink-0 bg-primary-soft sm:w-36">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {l.cover_url ? <img src={l.cover_url} alt="" loading="lazy" className="size-full object-cover" style={l.cover_blur ? { backgroundImage: `url(${l.cover_blur})`, backgroundSize: "cover" } : undefined} /> : <PinScene />}
          {l.boosted && <span className="absolute left-2 top-2 rounded-full bg-accent px-2 py-0.5 text-[10px] font-extrabold">Featured</span>}
        </div>
        <div className="min-w-0 p-3">
          <p className="font-extrabold">{formatKES(l.price_from)} <span className="text-xs font-medium text-muted">per person</span></p>
          <p className="truncate text-sm font-semibold">{l.title}</p>
          <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-muted"><MapPin size={12} aria-hidden />{l.area} · {l.house ? HOUSE_LABEL[l.house] : ""}{l.distance_km != null ? ` · ${l.distance_km.toFixed(1)} km` : ""}</p>
          <p className="mt-0.5 text-xs text-muted">{l.spots_open} of {l.people_total} spots open</p>
          <div className="mt-1.5 flex flex-wrap items-center gap-1">
            {l.price_dropped && <span className="rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-extrabold text-red-700">Price dropped</span>}
            {l.host_verified && <span className="inline-flex items-center gap-0.5 rounded-full bg-primary-soft px-2 py-0.5 text-[10px] font-extrabold text-primary-dark"><BadgeCheck size={11} aria-hidden />Verified</span>}
            {match && <span className="rounded-full bg-lavender/40 px-2 py-0.5 text-[10px] font-extrabold" title={match.reasons.join(", ")}>{match.score}% match</span>}
          </div>
          {match && match.reasons.length > 0 && <p className="mt-1 line-clamp-1 text-[11px] text-muted">{match.reasons.slice(0, 2).join(" · ")}</p>}
        </div>
      </Link>
      <motion.button
        type="button" aria-pressed={saved} aria-label={saved ? "Remove from saved" : "Save this room"}
        onClick={() => onSave(l.id)} whileTap={{ scale: 0.8 }}
        className="absolute right-1 top-1 grid size-11 place-items-center rounded-full bg-white/90"
      >
        <motion.span key={String(saved)} initial={{ scale: saved ? 0.4 : 1 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 500, damping: 12 }}>
          <Heart size={20} className={saved ? "fill-red-500 text-red-500" : "text-muted"} aria-hidden />
        </motion.span>
      </motion.button>
    </motion.article>
  );
}

export function CardSkeleton() {
  return <div aria-hidden className="flex h-32 animate-pulse overflow-hidden rounded-card border border-line bg-card"><div className="w-36 bg-line" /><div className="flex-1 space-y-2 p-3"><div className="h-4 w-1/2 rounded bg-line" /><div className="h-3 w-3/4 rounded bg-line" /><div className="h-3 w-1/3 rounded bg-line" /></div></div>;
}
