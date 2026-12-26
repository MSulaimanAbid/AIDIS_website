/**
 * @file The homepage ("/").
 *
 * What it does: sets the page metadata and lays out the hero followed by short preview
 * sections that link on to the full pages.
 *
 * Why it exists: it is the site's landing page; it introduces AIDIS and sends visitors to
 * the services, work, about and contact pages.
 */
import type { Metadata } from "next";
import { pageMetadata } from "@/lib/metadata";
import { site } from "@/lib/site";
import { Hero } from "@/components/sections/Hero";
import {
  AboutStrip,
  ContactSection,
  FeaturedPrototypes,
  ProcessSection,
  ServicesSection,
} from "@/components/sections/HomeSections";
import { PageTransition } from "@/components/motion/PageTransition";
import { StructuredData } from "@/components/seo/StructuredData";

/** Page title, description and canonical path for search engines and share cards. */
export const metadata: Metadata = pageMetadata({ description: site.summary, path: "/" });

/**
 * Renders the homepage.
 *
 * Input: none.
 * Output: the hero and the homepage preview sections inside a PageTransition.
 *
 * Why: Next.js renders this default export for "/".
 */
export default function Home() {
  return (
    <PageTransition>
      {/* Organization and WebSite details for search engines (from lib/site.ts only). */}
      <StructuredData />
      {/* A focused landing page: hero, then short previews that lead to the dedicated pages
          (services, featured projects, how we work, about AIDIS) and a call to the Contact page.
          Headings follow the concept video; names, descriptions and facts are the approved ones. */}
      <Hero />
      <ServicesSection />
      <FeaturedPrototypes />
      <ProcessSection />
      <AboutStrip />
      <ContactSection />
    </PageTransition>
  );
}
