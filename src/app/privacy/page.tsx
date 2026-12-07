import type { Metadata } from "next";
import { SitePage } from "@/components/legal/Page";
import { brand } from "@/config/brand";
import { getSupportEmail } from "@/data/landing";

export const metadata: Metadata = { title: "Privacy Policy" };

export default async function Privacy() {
  const support = await getSupportEmail(brand.support.email);
  return (
    <SitePage title="Privacy Policy">
      <p>{brand.name} is operated by {brand.company.name} (“we”, “us”). This policy explains what we collect, why, and the choices you have.</p>
      <h2>What we collect</h2>
      <ul>
        <li>Account details: phone number or email, name, and the profile information you choose to add.</li>
        <li>Listings, photos, messages and viewing requests you create in the app.</li>
        <li>Location, only when you place a pin or choose “near me”.</li>
        <li>Basic usage data on our public pages, collected without cookies that track you across sites.</li>
      </ul>
      <h2>How we use it</h2>
      <p>To run the service, match people with rooms, keep the platform safe, send notifications you ask for, and process boost payments.</p>
      <h2>What others can see</h2>
      <p>Listing pins show an approximate area unless the host chooses otherwise. Phone numbers and exact addresses stay private until you choose to share them.</p>
      <h2>Your choices</h2>
      <p>You can edit or delete your listings and profile at any time, and ask us to delete your account by writing to <a href={`mailto:${support}`}>{support}</a>.</p>
      <p>Last updated: {new Date().getFullYear()}.</p>
    </SitePage>
  );
}
