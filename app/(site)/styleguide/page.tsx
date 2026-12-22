import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CtaPanel } from "@/components/blocks/CtaPanel";
import { FeatureGrid } from "@/components/blocks/FeatureGrid";
import { ProjectCard } from "@/components/blocks/ProjectCard";
import { RelatedServices } from "@/components/blocks/RelatedServices";
import { Steps } from "@/components/blocks/Steps";
import { pilotSteps } from "@/components/sections/HomeSections";
import { BarMotif } from "@/components/sections/BarMotif";
import { Stage } from "@/components/layout/Stage";
import { Alert } from "@/components/ui/Alert";
import { Button, ButtonLink, TextLink } from "@/components/ui/Button";
import { Card, LinkCard } from "@/components/ui/Card";
import { SelectField, TextAreaField, TextField } from "@/components/ui/Field";
import { StatusLabel } from "@/components/ui/StatusLabel";
import { Section, SectionHeading } from "@/components/ui/Section";
import { PageTransition } from "@/components/motion/PageTransition";

/*
 * Development-only reference for the design system. Production builds return 404 and the
 * page is never linked or listed in the sitemap. Sample copy here is placeholder, not site content.
 */

export const metadata: Metadata = { title: "Style guide", robots: { index: false } };

const swatches = [
  ["night", "#08060D", "bg-night", "Page background"],
  ["night-900", "#10091B", "bg-night-900", "Secondary background"],
  ["surface", "#130C20", "bg-surface", "Cards, panels"],
  ["surface-2", "#1B1229", "bg-surface-2", "Fields, hovered cards"],
  ["deep", "#16002F", "bg-deep", "Brand atmosphere"],
  ["primary", "#6B35A8", "bg-primary", "Fills and actions only"],
  ["lavender", "#B99AFF", "bg-lavender", "Accents, links"],
  ["muted", "#B9B2C5", "bg-muted", "Secondary text"],
  ["white", "#FFFFFF", "bg-white", "Primary text"],
] as const;

function SampleVisual() {
  return (
    <div aria-hidden="true" className="h-full bg-deep p-6">
      <BarMotif className="h-full" />
    </div>
  );
}

export default function StyleguidePage() {
  if (process.env.NODE_ENV === "production") notFound();

  return (
    <PageTransition>
      <Stage labelledBy="sg-title" arc>
        <div className="mx-auto flex max-w-3xl flex-col items-center gap-7 text-center">
          <span className="inline-flex items-center gap-2 rounded-full glass-soft px-4 py-1.5 text-sm font-medium text-on-night-muted">
            <span className="size-1.5 rounded-full bg-lavender" />
            Design system · development only
          </span>
          <h1
            id="sg-title"
            className="text-sheen text-display-sm font-medium tracking-tight text-balance md:text-display lg:text-hero"
          >
            One dark language for every page
          </h1>
          <p className="measure text-lead text-on-night-muted">
            Near-black foundation, purple light from the edges, white headlines and lavender
            accents.
          </p>
          <div className="flex flex-col gap-3 pt-2 sm:flex-row">
            <ButtonLink href="/contact" variant="primary" size="lg">
              Primary
            </ButtonLink>
            <ButtonLink href="/services" variant="secondary" size="lg">
              Secondary
            </ButtonLink>
          </div>
        </div>
      </Stage>

      <Section labelledBy="sg-colour">
        <SectionHeading
          id="sg-colour"
          eyebrow="Tokens"
          title="Colour"
          intro="Black and near-black set the foundation, purple is reserved for actions and light, white carries the words."
        />
        <ul className="mt-12 grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-5">
          {swatches.map(([name, hex, cls, use]) => (
            <li key={name} className="overflow-hidden rounded-card border border-line bg-surface">
              <span className={`block h-20 border-b border-line ${cls}`} />
              <span className="block p-4 text-sm leading-5">
                <strong className="font-semibold text-white">{name}</strong>
                <span className="block text-muted">{hex}</span>
                <span className="mt-1 block text-muted">{use}</span>
              </span>
            </li>
          ))}
        </ul>
      </Section>

      <Section labelledBy="sg-type" tone="tinted">
        <SectionHeading
          id="sg-type"
          eyebrow="Tokens"
          title="Type"
          intro="Headings in DM Sans (medium weight, slightly tight), body in Inter."
        />
        <div className="mt-12 flex flex-col gap-6 text-white">
          <p className="font-display text-display-sm font-medium tracking-tight md:text-hero">
            Hero · 72/74
          </p>
          <p className="font-display text-headline font-medium tracking-tight">Headline · 56/62</p>
          <p className="font-display text-title font-medium tracking-tight">Title · 40/48</p>
          <p className="font-display text-subtitle font-medium">Subtitle · 22/30</p>
          <p className="measure text-lead text-muted">
            Lead · 20/30 — short supporting text under a headline, in muted white.
          </p>
          <p className="measure text-body text-muted">
            Body · 18/28 — readable paragraphs at about 65 characters per line.
          </p>
          <p className="text-label font-semibold">Label · 16/22</p>
        </div>
      </Section>

      <Section labelledBy="sg-buttons">
        <SectionHeading
          id="sg-buttons"
          eyebrow="Components"
          title="Buttons and links"
          intro="Rounded rectangles with a 44px minimum height. One white primary action per view."
        />
        <div className="mt-12 flex flex-wrap items-center gap-4">
          <Button variant="primary" size="lg">
            Primary
          </Button>
          <Button variant="secondary" size="lg">
            Secondary
          </Button>
          <Button variant="lavender" size="lg">
            Lavender
          </Button>
          <Button variant="accent" size="sm">
            Accent · header
          </Button>
          <Button variant="primary" arrow>
            With arrow
          </Button>
          <Button variant="secondary" disabled>
            Disabled
          </Button>
          <TextLink href="/services">Text link</TextLink>
        </div>
      </Section>

      <Section labelledBy="sg-cards-ui" tone="tinted">
        <SectionHeading id="sg-cards-ui" eyebrow="Components" title="Cards and status" />
        <div className="mt-12 grid gap-6 md:grid-cols-3">
          <LinkCard
            href="/services"
            title="Link card"
            eyebrow={<StatusLabel tone="brand">Brand</StatusLabel>}
          >
            The whole card opens the link; it lifts slightly on hover.
          </LinkCard>
          <Card>
            <h3 className="text-subtitle font-medium text-white">Card</h3>
            <p className="mt-4 text-muted">Static panel on the surface colour.</p>
          </Card>
          <Card tone="tinted">
            <h3 className="text-subtitle font-medium text-white">Tinted card</h3>
            <p className="mt-4 text-muted">A faint lavender wash for grouped facts.</p>
          </Card>
        </div>
        <div className="mt-8 flex flex-wrap gap-3">
          <StatusLabel>Neutral</StatusLabel>
          <StatusLabel tone="brand">Prototype</StatusLabel>
          <StatusLabel tone="success">Matched</StatusLabel>
          <StatusLabel tone="warning">To review</StatusLabel>
          <StatusLabel tone="danger">Blocked</StatusLabel>
        </div>
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          <Alert title="Information">A calm note on a lavender wash.</Alert>
          <Alert tone="success" title="Sent">
            Your brief reached the studio.
          </Alert>
          <Alert tone="warning" title="Check this">
            One field needs attention.
          </Alert>
          <Alert tone="error" title="Not sent">
            Please try again.
          </Alert>
        </div>
      </Section>

      <Section labelledBy="sg-form">
        <SectionHeading id="sg-form" eyebrow="Components" title="Form fields" />
        <div className="mt-12 grid max-w-2xl gap-6">
          <TextField name="sg-name" label="Your name" autoComplete="off" />
          <SelectField
            name="sg-service"
            label="Service"
            options={[
              { value: "", label: "Choose a service" },
              { value: "ai", label: "AI Development" },
            ]}
          />
          <TextField
            name="sg-email"
            label="Email"
            error="Enter an email address like name@company.com."
            defaultValue="name@"
          />
          <TextAreaField
            name="sg-message"
            label="Message"
            optional
            rows={3}
            hint="A few lines is enough."
          />
        </div>
      </Section>

      <Section labelledBy="sg-features" tone="tinted">
        <SectionHeading id="sg-features" eyebrow="Block" title="Feature grid" />
        <FeatureGrid
          className="mt-10"
          items={[
            { icon: "clock", title: "Saves time", text: "Short supporting text." },
            { icon: "search", title: "Finds answers", text: "Short supporting text." },
            { icon: "shield", title: "Keeps control", text: "Short supporting text." },
          ]}
        />
      </Section>

      <Section labelledBy="sg-steps">
        <SectionHeading id="sg-steps" eyebrow="Block" title="Steps — row and column" />
        <Steps className="mt-12" steps={pilotSteps} />
        <div className="mt-16 max-w-md">
          <Steps layout="column" steps={pilotSteps} />
        </div>
      </Section>

      <Section labelledBy="sg-steps-deep" tone="deep">
        <SectionHeading id="sg-steps-deep" eyebrow="Block" title="Steps on dark" onDeep />
        <Steps className="mt-12" steps={pilotSteps} onDeep />
      </Section>

      <Section labelledBy="sg-cards" tone="tinted">
        <SectionHeading id="sg-cards" eyebrow="Block" title="Project cards" />
        <ul className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          <li>
            <ProjectCard
              title="Linked project"
              description="Whole card opens the project."
              category="Custom Software Development"
              status={{ label: "Interactive prototype · fictional data", tone: "brand" }}
              visual={<SampleVisual />}
              href="/work"
            />
          </li>
          <li>
            <ProjectCard
              title="Unpublished project"
              category="Research"
              status={{ label: "Details to be published" }}
              visual={<SampleVisual />}
              note="Details will be published once approved."
            />
          </li>
        </ul>
      </Section>

      <Section labelledBy="sg-related">
        <SectionHeading id="sg-related" eyebrow="Block" title="Related services" />
        <RelatedServices className="mt-10" exclude="automation" />
      </Section>

      <CtaPanel
        id="sg-cta"
        eyebrow="Block"
        title="Closing panel with page-specific copy"
        text={<p>Each page passes its own title, text and action.</p>}
        action={{ href: "/contact", label: "Page action" }}
      />
    </PageTransition>
  );
}
