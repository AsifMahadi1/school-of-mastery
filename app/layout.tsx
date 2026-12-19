import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { siteConfig } from "@/lib/siteConfig";
import {
  SEO_DESCRIPTION,
  SEO_KEYWORDS,
  SEO_TITLE,
  SITE_URL,
  structuredData,
} from "@/lib/seo";
import "./globals.css";

/** Headings — BBH Bartle (wide uppercase display). */
const bbhBartle = localFont({
  src: [{ path: "../fonts/bbh-bartle.woff2", weight: "400", style: "normal" }],
  variable: "--font-bbh-bartle",
  display: "swap",
  fallback: ["ui-sans-serif", "system-ui", "sans-serif"],
});

/** Script / signature words — Bastliga One. */
const bastligaOne = localFont({
  src: [{ path: "../fonts/bastliga-one.ttf", weight: "400", style: "normal" }],
  variable: "--font-bastliga",
  display: "swap",
  fallback: ["ui-serif", "serif"],
});

/** Body — Jost (variable, 100–900 + italics). */
const jost = localFont({
  src: [
    { path: "../fonts/jost-variable.ttf", weight: "100 900", style: "normal" },
    { path: "../fonts/jost-italic-variable.ttf", weight: "100 900", style: "italic" },
  ],
  variable: "--font-jost",
  display: "swap",
  fallback: ["ui-sans-serif", "system-ui", "sans-serif"],
});

/**
 * SEO (Boss, Dec 2026: "SEO optimisation … বিশেষভাবে স্যারের নামটা").
 *
 * Every field here is head-only — no copy on the page changes. `metadataBase`
 * makes the canonical/OG URLs absolute, and the title leads with the
 * instructor's name so "Mohammad Ali Siddiki" is the first thing a search
 * result and a browser tab show.
 */
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: SEO_TITLE,
    template: `%s | ${siteConfig.name}`,
  },
  description: SEO_DESCRIPTION,
  keywords: SEO_KEYWORDS,
  applicationName: siteConfig.name,
  authors: [{ name: "Mohammad Ali Siddiki", url: `${SITE_URL}/#about` }],
  creator: "Mohammad Ali Siddiki",
  publisher: siteConfig.name,
  category: "Education",
  alternates: { canonical: "/" },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "/",
    siteName: siteConfig.name,
    title: SEO_TITLE,
    description: SEO_DESCRIPTION,
    images: [
      {
        url: "/og-image.jpg",
        width: 1200,
        height: 630,
        alt: `${siteConfig.name} — English course by Mohammad Ali Siddiki`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: SEO_TITLE,
    description: SEO_DESCRIPTION,
    images: ["/og-image.jpg"],
  },
  formatDetection: { telephone: false, address: false, email: false },
};

export const viewport: Viewport = {
  themeColor: "#000000",
  colorScheme: "dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${bbhBartle.variable} ${bastligaOne.variable} ${jost.variable} h-full`}
    >
      <body className="min-h-full bg-black text-white antialiased">
        {/* Scroll-reveal targets are hidden by CSS until JS reveals them; with
            JS off that would hide the whole page, so force them visible. */}
        <noscript>
          <style>{`[data-reveal]{opacity:1 !important;transform:none !important}`}</style>
        </noscript>
        {/* Structured data: Organization + Person (Mohammad Ali Siddiki) +
            Course + WebSite, so search engines can attribute the page to the
            instructor. Head-only — nothing here renders. */}
        <script
          type="application/ld+json"
          // The graph is built from static literals in lib/seo.ts, not user input.
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData()) }}
        />
        {children}
      </body>
    </html>
  );
}
