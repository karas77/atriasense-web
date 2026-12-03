import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { MotionConfig } from "motion/react";
import { LangProvider } from "@/components/providers/lang-provider";
import { SmoothScroll } from "@/components/providers/smooth-scroll";
import { content } from "@/lib/content";
import "./globals.css";
import "./story.css";
import "./glass.css";

// Apple kuralları: Apple cihazlarında SF Pro (sistem fontu, dosyası kopyalanmaz),
// diğerlerinde ona yakın Inter. Yığın globals.css'te --font-display / --font-body.
const inter = Inter({ subsets: ["latin", "latin-ext"], variable: "--font-inter", display: "swap" });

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
    <html lang="tr" className={inter.variable}>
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
