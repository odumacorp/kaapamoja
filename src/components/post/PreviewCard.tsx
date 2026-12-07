import { MapPin } from "lucide-react";
import { formatKES } from "@/lib/utils";
import { computeShares } from "@/lib/listing/split";
import { HOUSE_LABEL, RULES, type Draft } from "@/lib/listing/types";
import { PinScene } from "@/components/illustrations/Scenes";

export function PreviewCard({ d }: { d: Draft }) {
  const shares = computeShares(d.total_rent, d.split, d.rooms);
  const from = shares.length ? Math.min(...shares) : d.people_total ? Math.round(d.total_rent / d.people_total) : 0;
  const rules = RULES.filter(([k]) => d.rules[k]).slice(0, 3);
  return (
    <article aria-label="Preview of your listing" className="overflow-hidden rounded-card border border-line bg-card shadow-soft">
      <div className="aspect-[4/3] bg-primary-soft">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {d.photos[0] ? <img src={d.photos[0].url} alt="Cover photo" className="size-full object-cover" /> : <PinScene />}
      </div>
      <div className="p-4">
        <p className="text-xl font-extrabold">{from ? formatKES(from) : "KES –"} <span className="text-sm font-medium text-muted">per person</span></p>
        <p className="mt-1 font-semibold">{d.title || `${HOUSE_LABEL[d.house]}${d.area ? ` in ${d.area}` : ""}`}</p>
        <p className="mt-1 flex items-center gap-1 text-sm text-muted"><MapPin size={14} aria-hidden />{d.area || "Choose a location"} · {d.spots_open} of {d.people_total} spots open</p>
        {rules.length > 0 && <ul className="mt-3 flex flex-wrap gap-1.5">{rules.map(([k, l]) => <li key={k} className="rounded-full bg-primary-soft px-2.5 py-1 text-xs font-semibold text-primary-dark">{l}</li>)}</ul>}
      </div>
    </article>
  );
}
