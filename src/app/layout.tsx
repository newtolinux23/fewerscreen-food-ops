import type { Metadata, Viewport } from "next";
import { Fraunces, JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import { MotionProvider } from "@/components/MotionProvider";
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

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ?? "https://thechefbythecooper.com"
  ),
  title:
    "The Chef By The Cooper — Authentic Puerto Rican Meal Prep & Catering | Arlington, TX & DFW",
  description:
    "Authentic homemade Puerto Rican meal prep and catering in Arlington, TX & DFW. Five rotating Boricua dishes—order by Friday 8 PM, cooked fresh Saturday & Sunday, delivered Monday. No contracts, no subscriptions.",
  openGraph: {
    title: "The Chef By The Cooper — Authentic Puerto Rican Meal Prep & Catering",
    description:
      "Homemade Boricua flavor delivered fresh every Monday across Arlington, TX & DFW. Weekly 5-plate meal prep, Puerto Rican soups, custom meal prep, and office catering.",
    url: "https://thechefbythecooper.com",
    siteName: "The Chef By The Cooper",
    images: ["/images/hero-poster.jpg"],
  },
};

export const viewport: Viewport = {
  themeColor: "#1C1917",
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
      <body className="min-h-screen bg-[#FAF6F0] text-[#1C1917] antialiased selection:bg-[#C84B31] selection:text-[#FAF6F0]">
        <MotionProvider>{children}</MotionProvider>
      </body>
    </html>
  );
}
