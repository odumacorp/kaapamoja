import { brand } from "@/config/brand";
import Image from "next/image";
import { cn } from "@/lib/utils";

/** House outline with two doors, one teal and one peach: two people, one home. */
export function LogoMark({ size = 36, className }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      role="img"
      aria-label={`${brand.name} logo`}
      className={className}
    >
      <rect width="48" height="48" rx="14" fill="#E3F6F3" />
      <path
        d="M9 23.5 24 10l15 13.5"
        fill="none"
        stroke="#1D8A79"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M13 21v16a2 2 0 0 0 2 2h18a2 2 0 0 0 2-2V21"
        fill="#fff"
        stroke="#1D8A79"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <rect x="17" y="26" width="6" height="13" rx="3" fill="#2BB5A0" />
      <rect x="25" y="26" width="6" height="13" rx="3" fill="#FFB38A" />
    </svg>
  );
}

export function Logo({ className, showCompany = false }: { className?: string; showCompany?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark />
      <span className="leading-tight">
        <span className="block font-display text-lg font-extrabold text-foreground">{brand.name}</span>
        {showCompany && (
          <span className="flex items-center gap-1 text-[11px] font-medium text-muted">by <OdumaMark size={14} />{brand.company.name}</span>
        )}
      </span>
    </span>
  );
}

/** Oduma Corp's round logo. */
export function OdumaMark({ size = 24, className }: { size?: number; className?: string }) {
  return <Image src={`${brand.basePath}/brand/oduma-corp.png`} alt="" width={size} height={size} className={cn("shrink-0 rounded-full", className)} />;
}

/** Logo and name of the parent company, linking to its website. */
export function OdumaWordmark({ className }: { className?: string }) {
  return (
    <a
      href={brand.company.url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`${brand.company.name} website`}
      className={cn("inline-flex items-center gap-2 font-display text-base font-extrabold tracking-tight text-foreground", className)}
    >
      <OdumaMark size={32} />
      {brand.company.name}
    </a>
  );
}
