import type { Metadata } from "next";
import { SitePage } from "@/components/legal/Page";
import { brand } from "@/config/brand";
import { getSupportEmail } from "@/data/landing";

export const metadata: Metadata = { title: "Terms" };

export default async function Terms() {
  const support = await getSupportEmail(brand.support.email);
  return (
    <SitePage title="Terms of Use">
      <p>{brand.name} is operated by {brand.company.name}. By using it you agree to these terms.</p>
      <h2>Using the service</h2>
      <ul>
        <li>You must be 18 or older.</li>
        <li>Post only places you live in or are authorised to advertise, with accurate details and photos.</li>
        <li>Be respectful. Harassment, discrimination and scams lead to removal.</li>
      </ul>
      <h2>Meeting and paying</h2>
      <p>{brand.name} connects people; we are not a party to any tenancy. Never pay before you have viewed the house and met the people you would live with.</p>
      <h2>Boosts and payments</h2>
      <p>Landlords can pay to boost a listing. Boosts are paid by M-Pesa and run for the period you choose.</p>
      <h2>Moderation</h2>
      <p>We may hide listings, suspend accounts or remove content that breaks these terms. Listings expire after 30 days unless renewed.</p>
      <p>Questions: <a href={`mailto:${support}`}>{support}</a></p>
    </SitePage>
  );
}
