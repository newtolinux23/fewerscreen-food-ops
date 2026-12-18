import type { Metadata, Viewport } from "next";
import { Fraunces, JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import { MotionProvider } from "@/components/MotionProvider";
import { SITE_URL, TENANT } from "@/lib/tenant";
import "./globals.css";

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
  weight: ["500", "600", "700"],
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
  weight: ["400", "500", "600", "700"],
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains",
  display: "swap",
  weight: ["500", "600", "700"],
});

const OG_TITLE = "The Chef By The Cooper — Puerto Rican Meal Prep & Catering";
const OG_DESCRIPTION =
  "Homemade Boricua plates, cooked from scratch every weekend and delivered Monday across Arlington & DFW (Tuesday for East DFW) or ready for pickup. Weekly meal prep boxes, breakfasts, special orders and catering. No contracts.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title:
    "The Chef By The Cooper — Authentic Puerto Rican Meal Prep & Catering | Arlington, TX & DFW",
  description:
    "Authentic homemade Puerto Rican meal prep and catering in Arlington, TX & DFW. Order any number of plates from a weekly Boricua rotation — order by Friday 8 PM, cooked fresh Saturday & Sunday, delivered Monday. No contracts, no subscriptions.",
  applicationName: TENANT.name,
  keywords: [
    "Puerto Rican meal prep",
    "Puerto Rican food Arlington TX",
    "meal prep DFW",
    "Puerto Rican catering Dallas Fort Worth",
    "comida puertorriqueña Arlington",
  ],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: "/",
    siteName: TENANT.name,
    title: OG_TITLE,
    description: OG_DESCRIPTION,
    locale: "en_US",
    alternateLocale: ["es_US"],
    images: [
      {
        url: TENANT.media.ogImage,
        width: 1200,
        height: 630,
        alt: "Volcan Mofongo (special order) with beef, chicken and shrimp — The Chef By The Cooper, Arlington TX",
        type: "image/jpeg",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: OG_TITLE,
    description: OG_DESCRIPTION,
    images: [TENANT.media.ogImage],
  },
  robots: { index: true, follow: true },
  formatDetection: { telephone: true, email: true, address: false },
};

const JSON_LD = {
  "@context": "https://schema.org",
  "@type": "FoodEstablishment",
  name: TENANT.name,
  url: SITE_URL,
  image: `${SITE_URL}${TENANT.media.ogImage}`,
  telephone: TENANT.contact.phoneE164,
  email: TENANT.contact.email,
  servesCuisine: ["Puerto Rican", "Caribbean", "Latin American"],
  areaServed: ["Arlington, TX", "Dallas–Fort Worth, TX"],
  address: {
    "@type": "PostalAddress",
    addressLocality: TENANT.contact.city,
    addressRegion: TENANT.contact.region,
    addressCountry: TENANT.contact.country,
  },
  sameAs: [TENANT.contact.instagramUrl],
  priceRange: "$$",
};

export const viewport: Viewport = {
  themeColor: "#004529",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${fraunces.variable} ${plusJakarta.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen bg-paper text-ink antialiased selection:bg-brand selection:text-ink">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }}
        />
        <MotionProvider>{children}</MotionProvider>
      </body>
    </html>
  );
}
