"use client";

import { useT } from "@/i18n/LocaleProvider";

/** Shows only real counts, and only once they pass the threshold set in admin settings. */
export function Stats({ rooms, areas, minRooms, minAreas }: { rooms: number; areas: number; minRooms: number; minAreas: number }) {
  const { t } = useT();
  const items = [
    rooms >= minRooms && { n: rooms, label: t("stats.rooms") },
    areas >= minAreas && { n: areas, label: t("stats.areas") },
  ].filter(Boolean) as { n: number; label: string }[];
  if (!items.length) return null;
  return (
    <section aria-label="Live numbers" className="mx-auto flex max-w-6xl flex-wrap justify-center gap-10 px-4 py-8">
      {items.map((i) => (
        <p key={i.label} className="text-center">
          <span className="block font-display text-4xl font-extrabold text-primary-dark">{i.n.toLocaleString("en-KE")}</span>
          <span className="text-muted">{i.label}</span>
        </p>
      ))}
    </section>
  );
}
