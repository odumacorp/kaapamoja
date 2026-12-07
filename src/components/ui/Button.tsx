import Link from "next/link";
import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

const styles = {
  primary: "bg-primary-dark text-white hover:bg-[#17705f] shadow-soft",
  accent: "bg-accent text-foreground hover:bg-[#ffa573] shadow-soft",
  ghost: "bg-white text-foreground border border-line hover:bg-primary-soft",
};

export function ButtonLink({
  href,
  children,
  variant = "primary",
  className,
  track,
}: {
  href: string;
  children: ReactNode;
  variant?: keyof typeof styles;
  className?: string;
  track?: string;
}) {
  return (
    <Link
      href={href}
      data-track={track}
      className={cn(
        "inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-6 text-[15px] font-bold transition-all hover:-translate-y-0.5 active:translate-y-0",
        styles[variant],
        className,
      )}
    >
      {children}
    </Link>
  );
}
