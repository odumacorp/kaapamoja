"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { PinScene } from "@/components/illustrations/Scenes";

export type Photo = { url: string; blur_data: string | null };

export function Gallery({ photos, title }: { photos: Photo[]; title: string }) {
  const [open, setOpen] = useState<number | null>(null);
  const strip = useRef<HTMLUListElement>(null);
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    if (open === null) return;
    const h = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
      if (e.key === "ArrowRight") setOpen((o) => (o === null ? o : (o + 1) % photos.length));
      if (e.key === "ArrowLeft") setOpen((o) => (o === null ? o : (o - 1 + photos.length) % photos.length));
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", h);
    return () => { window.removeEventListener("keydown", h); document.body.style.overflow = ""; };
  }, [open, photos.length]);

  if (photos.length === 0) return <div className="aspect-[16/10] overflow-hidden rounded-card bg-primary-soft"><PinScene /></div>;

  return (
    <>
      <div className="relative">
        <ul ref={strip} onScroll={(e) => setIdx(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
          className="flex snap-x snap-mandatory overflow-x-auto rounded-card [scrollbar-width:none]" aria-label="Photos, swipe to browse">
          {photos.map((p, i) => (
            <li key={p.url} className="aspect-[16/10] w-full shrink-0 snap-center">
              <button type="button" onClick={() => setOpen(i)} className="size-full" aria-label={`Open photo ${i + 1} of ${photos.length} full screen`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.url} alt={`${title}, photo ${i + 1}`} loading={i === 0 ? "eager" : "lazy"} className="size-full object-cover" style={p.blur_data ? { backgroundImage: `url(${p.blur_data})`, backgroundSize: "cover" } : undefined} />
              </button>
            </li>
          ))}
        </ul>
        {photos.length > 1 && <span className="absolute bottom-3 right-3 rounded-full bg-black/60 px-3 py-1 text-xs font-bold text-white" aria-hidden>{idx + 1} / {photos.length}</span>}
      </div>
      {open !== null && (
        <div role="dialog" aria-modal="true" aria-label="Photo viewer" className="fixed inset-0 z-50 grid place-items-center bg-black/95">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photos[open].url} alt={`${title}, photo ${open + 1}`} className="max-h-dvh max-w-full object-contain" />
          <button type="button" autoFocus aria-label="Close" onClick={() => setOpen(null)} className="absolute right-3 top-3 grid size-12 place-items-center rounded-full bg-white/90"><X /></button>
          {photos.length > 1 && <>
            <button type="button" aria-label="Previous photo" onClick={() => setOpen((open - 1 + photos.length) % photos.length)} className="absolute left-3 top-1/2 grid size-12 -translate-y-1/2 place-items-center rounded-full bg-white/90"><ChevronLeft /></button>
            <button type="button" aria-label="Next photo" onClick={() => setOpen((open + 1) % photos.length)} className="absolute right-3 top-1/2 grid size-12 -translate-y-1/2 place-items-center rounded-full bg-white/90"><ChevronRight /></button>
          </>}
        </div>
      )}
    </>
  );
}
