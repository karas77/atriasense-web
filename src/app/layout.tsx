import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, DM_Mono, Space_Grotesk } from "next/font/google";
import { MotionConfig } from "motion/react";
import { LangProvider } from "@/components/providers/lang-provider";
import { SmoothScroll } from "@/components/providers/smooth-scroll";
import { content } from "@/lib/content";
import "./globals.css";
import "./story.css";

// Eski siteyle aynı fontlar: başlıklar Bricolage Grotesque, metin Space Grotesk.
// İkisi de latin-ext ile Türkçe karakterleri (ğ ş ı İ ç ö ü) içerir.
const display = Bricolage_Grotesque({ subsets: ["latin", "latin-ext"], variable: "--font-display", display: "swap" });
const sans = Space_Grotesk({ subsets: ["latin", "latin-ext"], variable: "--font-body", display: "swap" });
const mono = DM_Mono({ subsets: ["latin", "latin-ext"], variable: "--font-dm-mono", display: "swap", weight: ["400", "500"] });

export const metadata: Metadata = {
  metadataBase: new URL("https://atriasense.com"),
  title: content.tr.meta.title,
  description: content.tr.meta.description,
  icons: { icon: "/img/emblem-96.webp" },
  openGraph: {
    title: content.tr.meta.title,
    description: content.tr.meta.description,
    images: ["/img/still-lens-ready.webp"],
    locale: "tr_TR",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#FBFAF7",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="tr" className={`${display.variable} ${sans.variable} ${mono.variable}`}>
      <head>
        {/* Kaydırma dizisinin ilk karesi: poster ve tuval aynı anda hazır olsun. */}
        <link rel="preload" as="image" href="/img/still-lens-front.webp" fetchPriority="high" />
      </head>
      <body>
        <MotionConfig reducedMotion="user">
          <LangProvider>
            <SmoothScroll>{children}</SmoothScroll>
          </LangProvider>
        </MotionConfig>
      </body>
    </html>
  );
}
