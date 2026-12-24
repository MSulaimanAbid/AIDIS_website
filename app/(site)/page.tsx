import type { Metadata } from "next";
import { pageMetadata } from "@/lib/metadata";
import { site } from "@/lib/site";
import { Hero } from "@/components/sections/Hero";
import {
  AboutStrip,
  ClosingInvitation,
  FeaturedPrototypes,
  PilotProcess,
  ServicesSection,
  TechStack,
} from "@/components/sections/HomeSections";
import { PageTransition } from "@/components/motion/PageTransition";

export const metadata: Metadata = pageMetadata({ description: site.summary, path: "/" });

export default function Home() {
  return (
    <PageTransition>
      {/* Seven sections (client decision, Dec 2026): first screen with the tagline and an excerpt
          of the order review prototype, the five services, the three prototypes as featured
          cards, how a paid pilot works, the tools AIDIS builds with, AIDIS in brief, and one
          invitation. Everything shown already exists elsewhere on the site; nothing is new copy
          about clients or results. */}
      <Hero />
      <ServicesSection />
      <FeaturedPrototypes />
      <PilotProcess headingId="home-pilot-title" track />
      <TechStack />
      <AboutStrip />
      <ClosingInvitation />
    </PageTransition>
  );
}
