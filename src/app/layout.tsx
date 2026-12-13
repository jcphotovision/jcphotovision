import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Inter } from "next/font/google";
import { InlineScript } from "@/components/inline-script";
import { DEFAULT_THEME, themeScript } from "@/lib/themes";
import { siteOrigin } from "@/lib/utils";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: "Jcphotovisions — Editorial Portrait Photography", template: "%s — Jcphotovisions" },
  description:
    "Portrait photography in Tallahassee, Florida. Birthdays, graduation, family & maternity, headshots and creative sessions — book online.",
  metadataBase: new URL(siteOrigin()),
  openGraph: { type: "website", siteName: "Jcphotovisions" },
};

export const viewport: Viewport = {
  themeColor: "#0a0a0b",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // The startup script may switch data-theme before React hydrates, hence suppressHydrationWarning.
    <html lang="en" data-theme={DEFAULT_THEME} className={`${inter.variable} ${cormorant.variable}`} suppressHydrationWarning>
      <head>
        <InlineScript html={themeScript} />
      </head>
      <body>
        <noscript>
          <style>{`.reveal{opacity:1!important;transform:none!important}`}</style>
        </noscript>
        {children}
      </body>
    </html>
  );
}
