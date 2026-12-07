import type { Metadata } from "next";
import { SitePage } from "@/components/legal/Page";
import { brand } from "@/config/brand";
import { getSupportEmail } from "@/data/landing";

export const metadata: Metadata = { title: "Contact" };

export default async function Contact() {
  const support = await getSupportEmail(brand.support.email);
  return (
    <SitePage title="Contact us">
      <p>Questions, feedback or a problem with a listing? We read every message.</p>
      <p>Email: <a href={`mailto:${support}`}>{support}</a></p>
      <p>To report a listing or a person, use the Report button on the listing, profile or chat. It reaches our review team directly.</p>
      <p>{brand.name} is operated by {brand.company.name}. <a href={brand.company.url}>odumacorp.com</a></p>
    </SitePage>
  );
}
