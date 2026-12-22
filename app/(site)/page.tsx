import type { Metadata } from "next";
import { pageMetadata } from "@/lib/metadata";
import { site } from "@/lib/site";
import { Hero } from "@/components/sections/Hero";
import { ClosingInvitation, ServicesSection } from "@/components/sections/HomeSections";
import { PageTransition } from "@/components/motion/PageTransition";

export const metadata: Metadata = pageMetadata({ description: site.summary, path: "/" });

export default function Home() {
  return (
    <PageTransition>
      {/* Minimal homepage (client decision): the first screen, the five services, one invitation.
          The order review demo lives on /services/automation; the other homepage sections
          (DemoSection, ProblemLinks, SampleWorkflows, PilotProcess) are kept in HomeSections. */}
      <Hero />
      <ServicesSection />
      <ClosingInvitation afterLightSection />
    </PageTransition>
  );
}
