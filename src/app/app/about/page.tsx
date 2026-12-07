import type { Metadata } from "next";
import { LogoMark, OdumaWordmark } from "@/components/brand/Logo";
import { brand } from "@/config/brand";

export const metadata: Metadata = { title: "About" };

export default function AppAbout() {
  return (
    <main className="mx-auto max-w-md px-6 py-10">
      <LogoMark size={64} />
      <h1 className="mt-4 text-3xl font-extrabold">{brand.name} by {brand.company.name}</h1>
      <p className="mt-3 text-muted">{brand.description}</p>
      <h2 className="mt-8 text-xl font-bold">About {brand.company.name}</h2>
      <p className="mt-2 text-muted">{brand.company.name} builds practical software for Kenya.</p>
      <p className="mt-3"><OdumaWordmark /></p>
      <p className="mt-1"><a className="font-semibold text-primary-dark underline" href={brand.company.url}>odumacorp.com</a></p>
      <h2 className="mt-8 text-xl font-bold">Support</h2>
      <p className="mt-2"><a className="font-semibold text-primary-dark underline" href={`mailto:${brand.support.email}`}>{brand.support.email}</a></p>
      <p className="mt-8 text-sm text-muted">Version {brand.appVersion}</p>
    </main>
  );
}
