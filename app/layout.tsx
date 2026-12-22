import type { Metadata, Viewport } from "next";
import { DM_Sans, Inter } from "next/font/google";
import { INTRO_BOOT_SCRIPT } from "@/components/intro/IntroOverlay";
import { REVEAL_BOOT_SCRIPT } from "@/components/motion/RevealObserver";
import { siteOrigin } from "@/lib/metadata";
import { site } from "@/lib/site";
import "./globals.css";

// Inter matches the company profile typography; next/font self-hosts it at build time.
const inter = Inter({ variable: "--font-inter", subsets: ["latin"], display: "swap" });
// Headings: DM Sans, a softer geometric face close to the colour reference (client decision).
const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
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

/** Root shell only. Public chrome lives in app/(site)/layout.tsx, staff chrome in app/admin. */
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // suppressHydrationWarning: the intro boot script may add a class to <html> before hydration.
    <html
      lang="en"
      className={`${inter.variable} ${dmSans.variable} h-full antialiased`}
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <head>
        {/* Decides before first paint whether the homepage opening animation plays. */}
        <script dangerouslySetInnerHTML={{ __html: INTRO_BOOT_SCRIPT }} />
        {/* Enables scroll reveal before first paint (skipped for reduced motion). */}
        <script dangerouslySetInnerHTML={{ __html: REVEAL_BOOT_SCRIPT }} />
      </head>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
