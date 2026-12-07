import { Header } from "@/components/landing/Header";
import { Hero } from "@/components/landing/Hero";
import { Stats } from "@/components/landing/Stats";
import { AppShowcase } from "@/components/landing/AppShowcase";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { MapPreview } from "@/components/landing/MapPreview";
import { RentSplit } from "@/components/landing/RentSplit";
import { Featured } from "@/components/landing/Featured";
import { Landlords } from "@/components/landing/Landlords";
import { Safety } from "@/components/landing/Safety";
import { Testimonials } from "@/components/landing/Testimonials";
import { InstallBanner } from "@/components/landing/InstallBanner";
import { Faq } from "@/components/landing/Faq";
import { Footer } from "@/components/landing/Footer";
import { Track } from "@/components/landing/Track";
import { brand } from "@/config/brand";
import { getFaqs, getFeaturedListings, getLandingSettings, getLiveStats, getMapPreviewListings, getTestimonials, getLandingContent } from "@/data/landing";

export const revalidate = 600;

export default async function Landing() {
  const [settings, stats, featured, mapListings, faqs, testimonials, content] = await Promise.all([
    
    getLandingSettings(), getLiveStats(), getFeaturedListings(), getMapPreviewListings(), getFaqs(), getTestimonials(), getLandingContent(),
  ]);

  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      name: brand.company.name,
      url: brand.company.url,
    },
    {
      "@context": "https://schema.org",
      "@type": "WebApplication",
      name: brand.name,
      description: brand.description,
      url: brand.siteUrl,
      applicationCategory: "LifestyleApplication",
      operatingSystem: "Any",
      publisher: { "@type": "Organization", name: brand.company.name, url: brand.company.url },
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
    },
  ];

  return (
    <>
      <Track />
      <Header />
      <main>
        <Hero title={content.heroTitle} sub={content.heroSub} areas={content.areas} />
        <Stats rooms={stats.rooms} areas={stats.areas} minRooms={settings.statsThreshold.rooms} minAreas={settings.statsThreshold.areas} />
        <AppShowcase />
        <HowItWorks />
        <MapPreview listings={mapListings} />
        <RentSplit />
        <Featured listings={featured} />
        <Landlords />
        <Safety extraTips={content.tips} />
        <Testimonials items={testimonials} />
        <InstallBanner showBadges={settings.showStoreBadges} />
        <Faq items={faqs} />
      </main>
      <Footer />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
    </>
  );
}
