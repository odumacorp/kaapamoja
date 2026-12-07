import type { Metadata } from "next";
import { SitePage } from "@/components/legal/Page";
import { OdumaWordmark } from "@/components/brand/Logo";
import { brand } from "@/config/brand";
import { getSupportEmail } from "@/data/landing";

export const metadata: Metadata = { title: "About", description: `About ${brand.name}, a product of ${brand.company.name}.` };

export default async function About() {
  const support = await getSupportEmail(brand.support.email);
  return (
    <SitePage title={`About ${brand.name}`}>
      <p>{brand.name} by {brand.company.name} helps people in Kenya find roommates to share an apartment, and helps landlords advertise vacant houses.</p>
      <p>Rent is a big part of life in Nairobi and the towns around it. Sharing makes it lighter, but only when you know who you are sharing with and what you have agreed. So every listing shows the rent split, the house rules and the host up front.</p>
      <h2>Made by {brand.company.name}</h2>
      <p><OdumaWordmark /></p>
      <p>{brand.company.name} builds practical software for Kenya. Visit <a href={brand.company.url}>odumacorp.com</a> to learn more.</p>
      <h2>Support</h2>
      <p>Write to us at <a href={`mailto:${support}`}>{support}</a>.</p>
    </SitePage>
  );
}
