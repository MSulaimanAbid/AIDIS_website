import type { Metadata, Viewport } from "next";
import { Archivo_Black, Silkscreen, Space_Grotesk, Space_Mono, VT323 } from "next/font/google";
import { INTRO_BOOT_SCRIPT } from "@/components/intro/intro-boot";
import { REVEAL_BOOT_SCRIPT } from "@/components/motion/RevealObserver";
import { siteOrigin } from "@/lib/metadata";
import { site } from "@/lib/site";
import "./globals.css";

// Reading text: Space Grotesk; next/font self-hosts every face at build time.
const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  display: "swap",
});
// Page and section headings: Archivo Black, heavy and uppercase (the concept video).
const archivoBlack = Archivo_Black({
  variable: "--font-archivo-black",
  subsets: ["latin"],
  weight: ["400"],
  display: "swap",
});
// Pixel labels, buttons and navigation.
const silkscreen = Silkscreen({
  variable: "--font-silkscreen",
  subsets: ["latin"],
  weight: ["400"],
  display: "swap",
});
// Figures, order IDs and code lines. Never the largest text, so not preloaded.
const spaceMono = Space_Mono({
  variable: "--font-space-mono",
  subsets: ["latin"],
  weight: ["400"],
  display: "swap",
  preload: false,
});

// The typed sentence in the four full-screen heroes only: a monospaced pixel terminal face, the
// freely licensed match for RetroUI's pixel type (Dec 2026 hero brief).
const vt323 = VT323({
  variable: "--font-vt323",
  subsets: ["latin"],
  weight: ["400"],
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
  themeColor: "#16002f",
};

/** Root shell only. Public chrome lives in app/(site)/layout.tsx, staff chrome in app/admin. */
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // suppressHydrationWarning: the boot scripts add classes to <html> before hydration.
    <html
      lang="en"
      className={`${spaceGrotesk.variable} ${archivoBlack.variable} ${silkscreen.variable} ${spaceMono.variable} ${vt323.variable} h-full antialiased`}
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <head>
        {/* Decides before first paint whether the opening animation plays (homepage, once per tab). */}
        <script dangerouslySetInnerHTML={{ __html: INTRO_BOOT_SCRIPT }} />
        {/* Enables scroll reveal before first paint (skipped for reduced motion). */}
        <script dangerouslySetInnerHTML={{ __html: REVEAL_BOOT_SCRIPT }} />
      </head>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
