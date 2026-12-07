import Link from "next/link";
import { Logo } from "@/components/brand/Logo";
import { Footer } from "@/components/landing/Footer";
import type { ReactNode } from "react";
import { BackHome } from "@/components/BackHome";

export function SitePage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <>
      <header className="border-b border-line bg-background">
        <div className="mx-auto flex h-16 max-w-3xl items-center px-4">
          <Link href="/" aria-label="Home"><Logo showCompany /></Link>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-8">
        <BackHome fallback="/" />
        <h1 className="mt-8 text-4xl font-extrabold">{title}</h1>
        <div className="mt-6 space-y-4 text-[17px] leading-relaxed [&_h2]:mt-8 [&_h2]:text-2xl [&_h2]:font-bold [&_a]:font-semibold [&_a]:text-primary-dark [&_a]:underline [&_ul]:list-disc [&_ul]:pl-6">
          {children}
        </div>
      </main>
      <Footer />
    </>
  );
}
