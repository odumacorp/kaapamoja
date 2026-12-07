/**
 * Single source of truth for product and company branding.
 * Change a value here and it updates the landing page, app, metadata,
 * manifest, structured data and legal pages.
 */
export const brand = {
  name: "Kaa Pamoja",
  tagline: "Find a room. Find your people.",
  description:
    "Kaa Pamoja helps people in Kenya find roommates to share apartments, and helps landlords advertise vacant houses.",
  company: {
    name: "Oduma Corp",
    url: "https://odumacorp.com",
  },
  /** Public site URL. Set NEXT_PUBLIC_SITE_URL in production. */
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  /** Where the app lives. Change to a full URL (e.g. https://app.kaapamoja.co.ke) to move it to a subdomain. */
  appBase: process.env.NEXT_PUBLIC_APP_URL ?? "/app",
  demoOnly: process.env.NEXT_PUBLIC_DEMO_ONLY === "true",
  /** Set only for the Pages preview, which is served from a sub-path. */
  basePath: process.env.NEXT_PUBLIC_BASE_PATH ?? "",
  support: {
    email: "support@odumacorp.com",
  },
  links: {
    contact: "/contact",
    privacy: "/privacy",
    terms: "/terms",
  },
  appVersion: "0.1.0",
  colors: {
    background: "#FAFAF7",
    primary: "#2BB5A0",
    accent: "#FFB38A",
    sky: "#8EC9F5",
    lavender: "#C7B8F5",
    text: "#1F2933",
    muted: "#6B7280",
  },
} as const;

/** Build a link into the app. Works for both "/app" paths and a future subdomain. */
export function appHref(path = ""): string {
  // The static preview on GitHub Pages has no app behind it, so every app link opens the demo.
  if (brand.demoOnly) return "/demo";
  const base = brand.appBase.replace(/\/$/, "");
  return `${base}${path}`;
}
