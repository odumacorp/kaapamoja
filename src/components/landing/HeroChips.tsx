import { BadgeCheck, MapPin, MessageCircle } from "lucide-react";

/** Floating example cards around the 3D block. They illustrate the app; they are not real listings. */
export function HeroChips() {
  const card = "absolute hidden rounded-2xl border border-line bg-white/95 p-3 shadow-lift backdrop-blur sm:block";
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      <div className={`${card} float-a left-0 top-6`}>
        <p className="flex items-center gap-1.5 text-xs font-bold text-muted"><MapPin size={13} className="text-primary-dark" />Kilimani · 3 bedroom</p>
        <p className="mt-0.5 text-lg font-extrabold">KES 21,000 <span className="text-xs font-medium text-muted">per person</span></p>
      </div>
      <div className={`${card} float-b right-0 top-1/3`}>
        <p className="flex items-center gap-1.5 text-xs font-bold text-primary-dark"><BadgeCheck size={14} />Verified host</p>
        <p className="mt-0.5 text-sm font-semibold">Rent split 3 ways</p>
        <div className="mt-1.5 flex h-2 w-32 overflow-hidden rounded-full"><span className="w-1/3 bg-[#2BB5A0]" /><span className="w-1/3 bg-[#FFB38A]" /><span className="w-1/3 bg-[#8EC9F5]" /></div>
      </div>
      <div className={`${card} float-a bottom-10 left-6`}>
        <p className="flex items-center gap-1.5 text-sm font-bold"><MessageCircle size={14} className="text-primary-dark" />“Is the room still free?”</p>
        <p className="mt-0.5 text-xs text-muted">Your number stays hidden</p>
      </div>
      <span className="absolute -left-4 top-1/2 size-3 rounded-full bg-accent drift" />
      <span className="absolute right-6 top-4 size-4 rounded-full bg-lavender drift" />
      <span className="absolute bottom-4 right-10 size-2.5 rounded-full bg-sky drift" />
    </div>
  );
}
