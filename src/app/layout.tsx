import type { Metadata, Viewport } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { brand } from "@/config/brand";
import { LocaleProvider } from "@/i18n/LocaleProvider";
import { RegisterSW } from "@/components/RegisterSW";
import { AuthSync } from "@/components/AuthSync";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta", display: "swap", weight: ["600", "700", "800"] });

const title = `${brand.name} by ${brand.company.name}: ${brand.tagline}`;

export const metadata: Metadata = {
  metadataBase: new URL(brand.siteUrl),
  title: { default: title, template: `%s | ${brand.name}` },
  description: brand.description,
  applicationName: brand.name,
  authors: [{ name: brand.company.name, url: brand.company.url }],
  creator: brand.company.name,
  publisher: brand.company.name,
  manifest: "/manifest.webmanifest",
  openGraph: {
    type: "website",
    siteName: brand.name,
    title,
    description: brand.description,
    locale: "en_KE",
  },
  twitter: { card: "summary_large_image", title, description: brand.description },
  appleWebApp: { capable: true, title: brand.name, statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: brand.colors.primary,
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${jakarta.variable}`}>
      <body className="min-h-dvh antialiased">
        <LocaleProvider>{children}</LocaleProvider>
        <RegisterSW />
        <AuthSync />
      </body>
    </html>
  );
}
