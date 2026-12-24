import type { Metadata } from "next";
import Link from "next/link";
import { pageMetadata } from "@/lib/metadata";
import { CtaPanel } from "@/components/blocks/CtaPanel";
import { PilotProcess } from "@/components/sections/HomeSections";
import { HeaderActions, PageHeader } from "@/components/sections/PageHeader";
import { ButtonLink, TextLink } from "@/components/ui/Button";
import { stretchedLinkClasses } from "@/components/ui/Card";
import { Icon } from "@/components/ui/Icon";
import { Section, SectionHeading } from "@/components/ui/Section";
import { getPublishedProject, projectHref } from "@/content/projects";
import { serviceHref, services } from "@/content/services";
import { PageTransition } from "@/components/motion/PageTransition";

export const metadata: Metadata = pageMetadata({
  title: "Services",
  description:
    "AI development, custom software, web development, data analytics and automation for startups, online retailers and growing businesses.",
  path: "/services",
});

/** Heading spacing to the content: 32px on phones, 40px from 768px, 48px from 1024px. */
const afterHeading = "mt-8 md:mt-10 lg:mt-12";

type Service = (typeof services)[number];

/**
 * The prototype to try for a service: Automation's order review lives on its own service page;
 * the others link to their project's live demo. Web Development has none.
 */
function prototypeFor(s: Service): { label: string; href: string } | null {
  if (s.demo === "order-review") {
    return { label: "Order payment review", href: `${serviceHref(s.slug)}#example` };
  }
  const project = s.relatedProject ? getPublishedProject(s.relatedProject) : undefined;
  return project ? { label: project.title, href: `${projectHref(project.slug)}#demo` } : null;
}

/** Underlined ink link: a column of lavender links would outweigh the page's one accent. */
const quietLink =
  "font-medium text-ink underline decoration-line-strong decoration-1 underline-offset-4 transition-colors duration-150 hover:text-lavender hover:decoration-lavender/40";

function TryIt({ s, className }: { s: Service; className: string }) {
  const prototype = prototypeFor(s);
  if (!prototype) {
    return (
      <span className={`${className} text-faint`}>
        <span aria-hidden="true">—</span>
        <span className="sr-only">No prototype</span>
      </span>
    );
  }
  return (
    <Link href={prototype.href} className={`${quietLink} ${className}`}>
      {prototype.label}
    </Link>
  );
}

/**
 * First-screen index of the five services: DM Mono number, name and the company profile's
 * one-sentence summary on hairlines. The whole row is the link; hover turns the name lavender.
 */
function ServiceIndex() {
  return (
    <nav aria-label="Choose a service">
      <ol className="border-b border-line">
        {services.map((s, i) => (
          <li key={s.slug} className="group relative border-t border-line">
            <div className="grid grid-cols-[2.5rem_minmax(0,1fr)_auto] items-baseline gap-x-4 gap-y-1 py-4">
              <span aria-hidden="true" className="font-mono text-meta text-faint">
                {String(i + 1).padStart(2, "0")}
              </span>
              <Link
                href={serviceHref(s.slug)}
                className={`${stretchedLinkClasses} font-medium text-ink transition-colors duration-150 group-hover:text-lavender`}
              >
                {s.title}
              </Link>
              <span className="row-span-2 flex h-6 items-center self-start">
                <Icon
                  name="arrow-right"
                  className="size-4.5 text-muted transition-colors duration-150 group-hover:text-lavender"
                />
              </span>
              <p className="col-start-2 text-small text-muted">{s.summary}</p>
            </div>
          </li>
        ))}
      </ol>
    </nav>
  );
}

/**
 * The five services side by side: the typical problem, what we build and the prototype to try.
 * A table from 1024px; below that, one block per service with a small label above each value.
 */
function CompareServices() {
  return (
    <Section labelledBy="compare-title">
      <SectionHeading id="compare-title" title="Compare services" />

      <table
        className={`${afterHeading} hidden w-full table-fixed border-collapse text-left lg:table`}
      >
        <caption className="sr-only">
          For each service: the typical problem, what we build and a prototype to try
        </caption>
        <colgroup>
          <col className="w-[18%]" />
          <col className="w-[30%]" />
          <col className="w-[30%]" />
          <col className="w-[22%]" />
        </colgroup>
        <thead>
          <tr className="border-b border-line text-small text-faint">
            <th scope="col" className="pr-8 pb-4 font-normal">
              Service
            </th>
            <th scope="col" className="pr-8 pb-4 font-normal">
              Typical problem
            </th>
            <th scope="col" className="pr-8 pb-4 font-normal">
              What we build
            </th>
            <th scope="col" className="pb-4 font-normal">
              Try it
            </th>
          </tr>
        </thead>
        <tbody>
          {services.map((s) => (
            <tr key={s.slug} className="border-b border-line align-top">
              {/* 12px cell padding plus a 12px link padding: 48px targets, first lines aligned. */}
              <th scope="row" className="py-3 pr-8 font-normal">
                <Link
                  href={serviceHref(s.slug)}
                  className="inline-block py-3 font-medium text-ink transition-colors duration-150 hover:text-lavender"
                >
                  {s.title}
                </Link>
              </th>
              <td className="py-6 pr-8 text-muted">{s.openingQuestion}</td>
              <td className="py-6 pr-8">
                <ul className="flex flex-col gap-1 text-muted">
                  {s.provides.map((p) => (
                    <li key={p.title}>{p.title}</li>
                  ))}
                </ul>
              </td>
              <td className="py-3">
                <TryIt s={s} className="inline-block py-3" />
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <ol className={`${afterHeading} border-b border-line lg:hidden`}>
        {services.map((s) => (
          <li key={s.slug} className="border-t border-line py-6">
            <h3 className="text-h3 text-ink">
              <Link
                href={serviceHref(s.slug)}
                className="inline-flex min-h-11 items-center transition-colors duration-150 hover:text-lavender"
              >
                {s.title}
              </Link>
            </h3>
            <dl className="mt-2 grid gap-x-8 gap-y-5 md:grid-cols-2">
              <div className="md:col-span-2">
                <dt className="text-small text-faint">Typical problem</dt>
                <dd className="mt-1 measure text-muted">{s.openingQuestion}</dd>
              </div>
              <div>
                <dt className="text-small text-faint">What we build</dt>
                <dd className="mt-1">
                  <ul className="flex flex-col gap-1 text-muted">
                    {s.provides.map((p) => (
                      <li key={p.title}>{p.title}</li>
                    ))}
                  </ul>
                </dd>
              </div>
              <div>
                <dt className="text-small text-faint">Try it</dt>
                <dd className="mt-1">
                  <TryIt s={s} className="inline-flex min-h-11 items-center" />
                </dd>
              </div>
            </dl>
          </li>
        ))}
      </ol>
    </Section>
  );
}

export default function ServicesPage() {
  return (
    <PageTransition>
      {/* Text and actions left; the numbered index of the five services right (below on phones). */}
      <PageHeader
        alignTop
        title="Five ways we help your team work smarter"
        intro={<p>Each service starts with one workflow your team already runs.</p>}
        visual={<ServiceIndex />}
      >
        <HeaderActions>
          <ButtonLink href="/contact" variant="primary" size="lg">
            Describe your task
          </ButtonLink>
          <TextLink href="#how-we-work" standalone>
            How a pilot works
          </TextLink>
        </HeaderActions>
      </PageHeader>

      <CompareServices />

      <PilotProcess />

      <CtaPanel
        id="services-cta-title"
        variant="row"
        title="Not sure which service fits?"
        text={<p>Describe the task and one example of the result you need.</p>}
        action={{ href: "/contact", label: "Describe your task" }}
      />
    </PageTransition>
  );
}
