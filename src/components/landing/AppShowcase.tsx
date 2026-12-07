import { BadgeCheck, MapPin, MessageCircle, PieChart, ShieldCheck } from "lucide-react";
import { Reveal } from "@/components/ui/Reveal";
import { ButtonLink } from "@/components/ui/Button";
import { appHref } from "@/config/brand";

const FEATURES = [
  { icon: MapPin, title: "Search on the map", body: "Zoom into the neighbourhood you want, or draw the area yourself." },
  { icon: PieChart, title: "See your exact share", body: "Every listing shows what each person pays, split the way the host chose." },
  { icon: MessageCircle, title: "Chat before you commit", body: "Message in the app. Phone numbers stay private until you both agree." },
  { icon: ShieldCheck, title: "Check who you are meeting", body: "Verified badges for phone, ID and landlords, plus a report button on every listing." },
];

function Phone() {
  const pins = [[78, 118, "21k", true], [160, 90, "15k", false], [210, 168, "18k", false], [96, 214, "24k", false], [186, 250, "12k", false]] as const;
  return (
    <div className="relative mx-auto w-[270px] sm:w-[300px]">
      <div className="absolute -inset-8 rounded-full bg-primary/15 blur-3xl" aria-hidden />
      <div className="float-b relative rounded-[42px] border-[10px] border-[#1F2933] bg-[#1F2933] shadow-lift">
        <div className="absolute left-1/2 top-2 z-10 h-5 w-24 -translate-x-1/2 rounded-full bg-[#1F2933]" aria-hidden />
        <div className="overflow-hidden rounded-[32px] bg-[#f4f1e8]">
          <svg viewBox="0 0 280 520" role="img" aria-label="Example of the map screen with price pins and a listing card" className="block w-full">
            <rect width="280" height="520" fill="#f1eee4" />
            <path d="M0 330 Q90 290 150 330 T280 300 L280 360 Q200 380 130 360 T0 380Z" fill="#cfe9f4" />
            <rect x="30" y="40" width="70" height="46" rx="10" fill="#dcefd3" /><rect x="170" y="130" width="84" height="60" rx="12" fill="#dcefd3" />
            <g stroke="#fff" strokeWidth="9" strokeLinecap="round" fill="none"><path d="M-10 120 L300 170" /><path d="M110 -10 L150 520" /><path d="M-10 240 L300 210" /><path d="M210 -10 L180 520" opacity=".8" /></g>
            <g stroke="#e7e1cf" strokeWidth="2" fill="none"><path d="M-10 120 L300 170" /><path d="M110 -10 L150 520" /><path d="M-10 240 L300 210" /></g>
            <rect x="14" y="28" width="252" height="40" rx="20" fill="#fff" /><circle cx="36" cy="48" r="7" fill="none" stroke="#5b6573" strokeWidth="2" /><rect x="52" y="44" width="90" height="8" rx="4" fill="#d6d3c9" />
            {pins.map(([x, y, t, hot]) => (
              <g key={t + x}>
                <circle cx={x} cy={y + 24} r="26" fill="#2BB5A0" opacity=".16" />
                <rect x={x - 24} y={y} width="48" height="26" rx="13" fill={hot ? "#1D8A79" : "#fff"} stroke="#fff" strokeWidth="3" />
                <text x={x} y={y + 18} textAnchor="middle" fontSize="12" fontWeight="800" fill={hot ? "#fff" : "#1F2933"}>{t}</text>
              </g>
            ))}
            <g transform="translate(14 392)">
              <rect width="252" height="104" rx="20" fill="#fff" />
              <rect x="10" y="10" width="84" height="84" rx="14" fill="#E3F6F3" />
              <rect x="22" y="30" width="60" height="50" rx="6" fill="#fff" /><rect x="22" y="22" width="60" height="10" rx="4" fill="#1D8A79" />
              <rect x="28" y="40" width="20" height="14" rx="3" fill="#FFB38A" /><rect x="54" y="40" width="20" height="14" rx="3" fill="#8EC9F5" /><rect x="28" y="60" width="20" height="14" rx="3" fill="#C7B8F5" /><rect x="54" y="60" width="20" height="14" rx="3" fill="#2BB5A0" />
              <text x="106" y="32" fontSize="17" fontWeight="800" fill="#1F2933">KES 21,000</text><text x="106" y="48" fontSize="10" fill="#5b6573">per person</text>
              <text x="106" y="66" fontSize="11" fontWeight="700" fill="#1F2933">Kilimani · 3 bedroom</text>
              <rect x="106" y="74" width="62" height="16" rx="8" fill="#E3F6F3" /><text x="137" y="85" textAnchor="middle" fontSize="9" fontWeight="800" fill="#1D8A79">Verified</text>
            </g>
          </svg>
        </div>
      </div>
      <p className="mt-3 text-center text-xs text-muted">Example screen</p>
    </div>
  );
}

export function AppShowcase() {
  return (
    <section aria-labelledby="showcase-h" className="relative overflow-hidden bg-gradient-to-b from-background via-primary-soft/60 to-background py-16 sm:py-24">
      <span aria-hidden className="drift pointer-events-none absolute -left-20 top-1/3 size-72 rounded-full bg-lavender/30 blur-3xl" />
      <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 md:grid-cols-2">
        <Reveal>
          <p className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-sm font-bold text-primary-dark shadow-soft"><BadgeCheck size={15} aria-hidden />Made for sharing</p>
          <h2 id="showcase-h" className="mt-4 text-3xl font-extrabold sm:text-4xl">Everything you need to find your people and your place</h2>
          <ul className="mt-8 space-y-5">
            {FEATURES.map(({ icon: Icon, title, body }) => (
              <li key={title} className="flex gap-4">
                <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-white text-primary-dark shadow-soft"><Icon size={22} aria-hidden /></span>
                <div><h3 className="text-lg font-bold">{title}</h3><p className="text-[15px] text-muted">{body}</p></div>
              </li>
            ))}
          </ul>
          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink href={appHref("/map")} track="Showcase: find a room">Find a room</ButtonLink>
            <ButtonLink href="/demo" variant="ghost" track="Showcase: try the demo">Try the demo</ButtonLink>
          </div>
        </Reveal>
        <Reveal delay={0.1}><Phone /></Reveal>
      </div>
    </section>
  );
}
