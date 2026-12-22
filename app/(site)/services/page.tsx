import type { Metadata } from "next";
import { pageMetadata } from "@/lib/metadata";
import { CtaPanel } from "@/components/blocks/CtaPanel";
import { PilotProcess, ServiceGrid } from "@/components/sections/HomeSections";
import { CapabilityLine } from "@/components/sections/Hero";
import { PageHeader } from "@/components/sections/PageHeader";
import { Section, SectionHeading } from "@/components/ui/Section";
import { ButtonLink } from "@/components/ui/Button";
import { PageTransition } from "@/components/motion/PageTransition";

export const metadata: Metadata = pageMetadata({
  title: "Services",
  description:
    "AI development, custom software, web development, data analytics and automation for startups, online retailers and growing businesses.",
  path: "/services",
});

export default function ServicesPage() {
  return (
    <PageTransition>
      {/* The line of services under the actions links to each service page; the grid below the
          first screen repeats them with icons and summaries. */}
      <PageHeader
        centered
        title="Five ways we help your team work smarter"
        intro="Each service starts with one workflow your team already runs."
        footer={<CapabilityLine linked />}
      >
        <div className="flex w-full flex-col justify-center gap-3 pt-2 sm:w-auto sm:flex-row sm:gap-4">
          <ButtonLink href="/contact" variant="primary" size="lg">
            Describe your task
          </ButtonLink>
          <ButtonLink href="#how-we-work" variant="secondary" size="lg">
            How a pilot works
          </ButtonLink>
        </div>
      </PageHeader>

      <Section labelledBy="service-list-title">
        <SectionHeading
          id="service-list-title"
          eyebrow="Compare services"
          title="What each service covers"
        />
        <ServiceGrid className="mt-12 md:mt-14" />
      </Section>

      <PilotProcess />

      <CtaPanel
        id="services-cta-title"
        title="Not sure which service fits?"
        text={<p>Describe the task and one example of the result you need.</p>}
        action={{ href: "/contact", label: "Describe your task" }}
        afterLightSection
      />
    </PageTransition>
  );
}
