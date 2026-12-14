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
    process.env.NEXT_PUBLIC_SITE_URL ?? "https://brasaandmesa.com"
  ),
  title: "BRASA & MESA — Wood-Fired Weekly Chef Meal Prep & Catering",
  description:
    "Five rotating small-batch wood-fired chef plates prepared fresh Saturday and delivered chilled Sunday. Build your 5, 10, or 15-meal box before Friday 8 PM.",
  openGraph: {
    title: "BRASA & MESA — Flagship Weekly Meal Prep & Catering",
    description:
      "Wood-fired chef plates ready in 3 minutes. 100% seed-oil free, 42–48g protein per plate, Sunday chilled delivery.",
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
