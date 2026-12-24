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

export const metadata: Metadata = pageMetadata({ description: site.summary, path: "/" });

export default function Home() {
  return (
    <PageTransition>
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
