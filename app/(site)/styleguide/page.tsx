/**
 * @file The style guide page ("/styleguide"), for development only.
 *
 * What it does: shows the design tokens (colours, type) and the shared components and blocks
 * (buttons, cards, status labels, alerts, form fields, grids, steps, frames, project cards,
 * closing panels) with sample content.
 *
 * Why it exists: a single place to check how every building block looks while developing.
 */
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { CtaPanel } from "@/components/blocks/CtaPanel";
import { FeatureGrid } from "@/components/blocks/FeatureGrid";
import { ProjectCard } from "@/components/blocks/ProjectCard";
import { RelatedServices } from "@/components/blocks/RelatedServices";
import { Steps } from "@/components/blocks/Steps";
import { VisualFrame } from "@/components/blocks/VisualFrame";
import { pilotSteps } from "@/components/sections/HomeSections";
import { BarMotif } from "@/components/sections/BarMotif";
import { HeaderActions, PageHeader } from "@/components/sections/PageHeader";
import { Alert } from "@/components/ui/Alert";
import { Button, TextLink } from "@/components/ui/Button";
import { Card, LinkCard } from "@/components/ui/Card";
import { SelectField, TextAreaField, TextField } from "@/components/ui/Field";
import { Icon } from "@/components/ui/Icon";
import { StatusLabel } from "@/components/ui/StatusLabel";
import { Section, SectionHeading } from "@/components/ui/Section";
import { PageTransition } from "@/components/motion/PageTransition";
import { cn } from "@/lib/cn";

/*
 * Development-only reference for the design system. Production builds return 404 and the
 * page is never linked or listed in the sitemap. Sample copy here is placeholder, not site content.
 */

// Kept out of search results even if it were ever reached.
export const metadata: Metadata = { title: "Style guide", robots: { index: false } };

/** Heading spacing to the content: 32px on phones, 40px from 768px, 48px from 1024px. */
const afterHeading = "mt-8 md:mt-10 lg:mt-12";

/** Background colours: [token name, hex, Tailwind class, where it is used]. */
const surfaces = [
  ["night", "#08060D", "bg-night", "Page"],
  ["surface", "#10091B", "bg-surface", "Cards, footer, frames, demos"],
  ["raised", "#1A1524", "bg-raised", "Inputs, secondary buttons, hovered cards"],
  ["overlay", "#25202F", "bg-overlay", "Pressed and open states"],
  ["deep", "#16002F", "bg-deep", "One closing band or panel per page"],
  ["primary", "#6B35A8", "bg-primary", "The primary button fill"],
  ["lavender", "#B99AFF", "bg-lavender", "Links, focus, marker bar"],
] as const;

/** Text colours: [token name, hex, Tailwind class, where it is used]. */
const textRoles = [
  ["ink", "#F4F1F8", "text-ink", "Headings and primary text"],
  ["muted", "#B9B2C5", "text-muted", "Body and secondary text"],
  ["faint", "#8E8999", "text-faint", "Meta, captions and placeholders only"],
] as const;

/** Heading sizes: [Tailwind class, label with sizes in px per breakpoint]. */
const typeScale = [
  ["text-display", "Display · 40 / 56 / 64 / 72 · home only"],
  ["text-h1", "H1 · 36 / 44 / 48 / 56"],
  ["text-h2", "H2 · 28 / 32 / 36"],
  ["text-h3", "H3 · 18 / 20"],
] as const;

/**
 * One colour sample.
 *
 * Input: `name`, the token name; `hex`, its value; `cls`, the background class to show;
 * `use`, where the colour is used.
 * Output: a list item with a colour block and its details.
 *
 * Why: makes each surface colour visible next to its name and purpose.
 */
function Swatch({ name, hex, cls, use }: { name: string; hex: string; cls: string; use: string }) {
  return (
    <li className="overflow-hidden rounded-card border border-line bg-surface">
      <span className={cn("block h-16 border-b border-line", cls)} />
      <span className="block p-4 text-small">
        <span className="block font-medium text-ink">{name}</span>
        <span className="block font-mono text-meta text-faint">{hex}</span>
        <span className="mt-1 block text-muted">{use}</span>
      </span>
    </li>
  );
}

/**
 * One labelled type sample row.
 *
 * Input: `label`, the style's name and sizes; `children`, the sample text.
 * Output: a row with the label beside (from 1024px) or above the sample.
 *
 * Why: lines up the type samples so their sizes can be compared.
 */
function Specimen({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid gap-2 border-t border-line py-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,9fr)] lg:items-baseline lg:gap-8">
      <p className="font-mono text-meta text-faint">{label}</p>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

/**
 * A placeholder picture for the sample project cards.
 *
 * Input: none.
 * Output: a decorative bar motif on the surface colour (hidden from screen readers).
 *
 * Why: ProjectCard needs a visual, and the style guide should not use real project art.
 */
function SampleVisual() {
  return (
    <div aria-hidden="true" className="h-full bg-surface p-6">
      <BarMotif className="h-full" />
    </div>
  );
}

/**
 * Renders the style guide.
 *
 * Input: none.
 * Output: the style guide sections inside a PageTransition, or the 404 page in production.
 *
 * Why: Next.js renders this default export for "/styleguide"; it only exists while developing.
 */
export default function StyleguidePage() {
  // Hide the page entirely in production builds.
  if (process.env.NODE_ENV === "production") notFound();

  return (
    <PageTransition>
      <PageHeader
        eyebrow="Design system · development only"
        title="One quiet language for every page"
        intro={
          <p>
            Purple-black surfaces, three text roles, one purple fill for the primary action and
            lavender for links, focus and the marker bar.
          </p>
        }
      >
        <HeaderActions>
          <Button variant="primary" size="lg">
            Primary
          </Button>
          <TextLink href="#sg-colour" standalone>
            Text link
          </TextLink>
        </HeaderActions>
      </PageHeader>

      <Section labelledBy="sg-colour">
        <SectionHeading
          id="sg-colour"
          eyebrow="Tokens"
          title="Colour"
          intro="Depth comes from surface steps and hairlines, never glows or shadows."
        />
        <ul className={cn(afterHeading, "grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4")}>
          {surfaces.map(([name, hex, cls, use]) => (
            <Swatch key={name} name={name} hex={hex} cls={cls} use={use} />
          ))}
        </ul>
        <ul className="mt-8 grid gap-4 sm:grid-cols-3">
          {textRoles.map(([name, hex, cls, use]) => (
            <li key={name} className="rounded-card border border-line bg-surface p-5">
              <p className={cn("text-h3", cls)}>{name}</p>
              <p className="mt-1 font-mono text-meta text-faint">{hex}</p>
              <p className="mt-2 text-small text-muted">{use}</p>
            </li>
          ))}
        </ul>
      </Section>

      <Section labelledBy="sg-type">
        <SectionHeading
          id="sg-type"
          eyebrow="Tokens"
          title="Type"
          intro="Archivo Black for headings, Space Grotesk for reading text, Silkscreen for pixel labels, buttons and navigation, Space Mono for figures and IDs, and VT323 for the typed hero lines."
        />
        <div className={cn(afterHeading, "border-b border-line")}>
          {typeScale.map(([cls, label]) => (
            <Specimen key={cls} label={label}>
              <p className={cn("font-display font-medium text-ink", cls)}>Smarter with AI</p>
            </Specimen>
          ))}
          <Specimen label="Lead · 17 / 18">
            <p className="measure text-lead text-muted">
              Short supporting text under a headline, in the secondary text colour.
            </p>
          </Specimen>
          <Specimen label="Body · 16 · long-form 18">
            <p className="measure text-body text-muted">
              Readable paragraphs at about 65 characters per line. Long documents use the larger
              reading size.
            </p>
          </Specimen>
          <Specimen label="Small · 14">
            <p className="text-small text-muted">Labels, hints and notes.</p>
          </Specimen>
          <Specimen label="Meta · Space Mono 12 / 13">
            <p className="font-mono text-meta text-faint">
              Order 1042 · PKR 4,500 · fictional data
            </p>
          </Specimen>
          {/* The two retro faces: pixel labels (Silkscreen) and the typed hero lines (VT323). */}
          <Specimen label="Pixel label · Silkscreen">
            <p className="pixel text-pixel text-lavender">Start a project</p>
          </Specimen>
          <Specimen label="Typed line · VT323">
            <p className="font-typewriter text-lead text-ink">Smart Decisions. Smart Solutions.</p>
          </Specimen>
        </div>
      </Section>

      <Section labelledBy="sg-buttons">
        <SectionHeading
          id="sg-buttons"
          eyebrow="Components"
          title="Buttons and links"
          intro="One primary action per view, a secondary or text link beside it. 44px minimum height; labels never wrap."
        />
        <div className={cn(afterHeading, "flex flex-wrap items-center gap-4")}>
          <Button variant="primary" size="lg">
            Primary · lg
          </Button>
          <Button variant="secondary" size="lg">
            Secondary · lg
          </Button>
          <Button variant="primary">Primary · md</Button>
          <Button variant="secondary" size="sm">
            Header · sm
          </Button>
          <Button variant="primary" arrow>
            With arrow
          </Button>
          <Button variant="secondary" disabled>
            Disabled
          </Button>
          <TextLink href="/services" standalone>
            Standalone text link
          </TextLink>
        </div>
        <p className="mt-6 measure text-muted">
          Inside a sentence a <TextLink href="/services">text link</TextLink> stays inline.
        </p>
      </Section>

      <Section labelledBy="sg-cards-ui">
        <SectionHeading
          id="sg-cards-ui"
          eyebrow="Components"
          title="Cards, status and the marker bar"
        />
        <div className={cn(afterHeading, "grid gap-4 md:grid-cols-3")}>
          <LinkCard
            href="/services"
            title="Link card"
            eyebrow={<StatusLabel tone="brand">Prototype</StatusLabel>}
          >
            The whole card opens the link; on hover the hairline strengthens and the fill steps up.
          </LinkCard>
          <Card>
            <h3 className="text-h3 text-ink">Card</h3>
            <p className="mt-2 text-muted">A static panel on the surface colour.</p>
          </Card>
          <div className="overflow-hidden rounded-card border border-line bg-surface">
            <ul>
              <li className="border-b border-line px-5 py-4 font-mono text-small text-faint">
                Order 1041 · Matched
              </li>
              <li className="marker-y border-b border-line px-5 py-4 font-mono text-small text-ink">
                Order 1042 · Short by PKR 500
              </li>
              <li className="px-5 py-4 font-mono text-small text-faint">Order 1044 · Matched</li>
            </ul>
          </div>
        </div>
        <div className="mt-8 flex flex-wrap gap-3">
          <StatusLabel>Neutral</StatusLabel>
          <StatusLabel tone="brand">Prototype</StatusLabel>
          <StatusLabel tone="success">Matched</StatusLabel>
          <StatusLabel tone="warning">To review</StatusLabel>
          <StatusLabel tone="danger">Blocked</StatusLabel>
        </div>
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          <Alert title="Information">A neutral note on the raised surface.</Alert>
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
        <div
          className={cn(
            afterHeading,
            "grid max-w-2xl gap-6 rounded-card border border-line bg-surface p-5 [--focus-gap:var(--color-surface)] sm:p-6",
          )}
        >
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
            placeholder="Placeholder text"
          />
          <TextField name="sg-disabled" label="Disabled" disabled defaultValue="Not editable" />
        </div>
      </Section>

      <Section labelledBy="sg-features">
        <SectionHeading id="sg-features" eyebrow="Block" title="Feature grid" />
        <FeatureGrid
          className={afterHeading}
          items={[
            { title: "Saves time", text: "Short supporting text." },
            { title: "Finds answers", text: "Short supporting text." },
            { title: "Keeps control", text: "Short supporting text." },
          ]}
        />
        <FeatureGrid
          className="mt-12"
          columns={2}
          items={[
            { icon: "clock", title: "With an icon", text: "18px, secondary text colour." },
            { icon: "search", title: "Two columns", text: "Side by side from 768px." },
          ]}
        />
      </Section>

      <Section labelledBy="sg-steps">
        <SectionHeading id="sg-steps" eyebrow="Block" title="Steps — row and column" />
        <Steps className={afterHeading} steps={pilotSteps} />
        <div className="mt-16 max-w-md">
          <Steps layout="column" steps={pilotSteps} />
        </div>
      </Section>

      <Section labelledBy="sg-frame">
        <SectionHeading id="sg-frame" eyebrow="Block" title="Visual frame" />
        <VisualFrame className={cn(afterHeading, "max-w-md")} label="Illustration · fictional data">
          <div className="flex h-40 items-end gap-3" aria-hidden="true">
            <Icon name="chart" className="size-4.5 text-muted" />
            <BarMotif className="h-full flex-1" />
          </div>
        </VisualFrame>
      </Section>

      <Section labelledBy="sg-cards">
        <SectionHeading id="sg-cards" eyebrow="Block" title="Project cards" />
        <ul className={cn(afterHeading, "grid gap-6 md:grid-cols-2 lg:grid-cols-3")}>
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
        <RelatedServices className={afterHeading} exclude="automation" />
      </Section>

      <CtaPanel
        id="sg-cta-row"
        variant="row"
        eyebrow="Block · row"
        title="Closing row on a hairline"
        text={<p>For pages that already use the deep purple.</p>}
        action={{ href: "/contact", label: "Page action" }}
        showEmail={false}
      />
      <CtaPanel
        id="sg-cta"
        variant="panel"
        eyebrow="Block · panel"
        title="Closing panel with page-specific copy"
        text={<p>Each page passes its own title, text and action.</p>}
        action={{ href: "/contact", label: "Page action" }}
      />
    </PageTransition>
  );
}
