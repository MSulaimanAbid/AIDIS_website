import type { Metadata, Viewport } from "next";
import { DM_Mono, DM_Sans, Inter } from "next/font/google";
import { REVEAL_BOOT_SCRIPT } from "@/components/motion/RevealObserver";
import { siteOrigin } from "@/lib/metadata";
import { site } from "@/lib/site";
import "./globals.css";

// Inter matches the company profile typography; next/font self-hosts it at build time.
const inter = Inter({ variable: "--font-inter", subsets: ["latin"], display: "swap" });
// Headings: DM Sans 500.
const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
  weight: ["500"],
  display: "swap",
});
// Meta, figures, order IDs and step numbers: DM Mono 400, one weight. Not preloaded, as it is
// never the largest text on a screen.
const dmMono = DM_Mono({
  variable: "--font-dm-mono",
  subsets: ["latin"],
  weight: ["400"],
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  metadataBase: siteOrigin,
  title: {
    default: `${site.name} — ${site.fullName}`,
    template: `%s · ${site.name}`,
  },
  description: site.summary,
};

export const viewport: Viewport = {
  themeColor: "#08060d",
};

/**
 * Root shell only. Public chrome lives in app/(site)/layout.tsx, staff chrome in app/admin.
 * The homepage opening animation (components/intro) is no longer mounted (Dec 2026 redesign).
 */
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // suppressHydrationWarning: the reveal boot script adds a class to <html> before hydration.
    <html
      lang="en"
      className={`${inter.variable} ${dmSans.variable} ${dmMono.variable} h-full antialiased`}
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <head>
        {/* Enables scroll reveal before first paint (skipped for reduced motion). */}
        <script dangerouslySetInnerHTML={{ __html: REVEAL_BOOT_SCRIPT }} />
      </head>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
