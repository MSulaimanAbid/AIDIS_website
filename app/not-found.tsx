import type { Metadata } from "next";
import { SiteChrome } from "@/components/layout/SiteChrome";
import Link from "next/link";
import { serviceIcons } from "@/components/blocks/service-icons";
import { PageHeader } from "@/components/sections/PageHeader";
import { PageTransition } from "@/components/motion/PageTransition";
import { ButtonLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { serviceHref, services } from "@/content/services";
import { primaryAction } from "@/lib/site";

export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false },
};

export default function NotFound() {
  // The root not-found boundary sits above the (site) layout, so it brings the public chrome itself.
  return (
    <SiteChrome>
      <PageTransition>
        <PageHeader
          arc
          centered
          eyebrow="404 · Page not found"
          title="We couldn’t find that page"
          intro={
            <p>
              The link may be out of date. You can browse our services or tell us about the task
              you’d like to improve.
            </p>
          }
          footer={
            <nav aria-label="Services" className="md:mx-auto md:w-fit">
              <ul className="grid gap-2 sm:grid-cols-2 md:flex md:flex-wrap md:justify-center">
                {services.map((s) => (
                  <li key={s.slug}>
                    <Link
                      href={serviceHref(s.slug)}
                      className="flex min-h-11 items-center gap-2 rounded-full glass-soft px-4 text-sm font-medium text-white transition-colors duration-200 hover:border-lavender/60"
                    >
                      <Icon name={serviceIcons[s.slug]} className="size-4 text-lavender" />
                      {s.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          }
        >
          <div className="flex w-full flex-col justify-center gap-3 pt-1 sm:w-auto sm:flex-row">
            <ButtonLink href={primaryAction.href} variant="primary-on-deep" size="lg" arrow>
              {primaryAction.label}
            </ButtonLink>
            <ButtonLink href="/" variant="secondary-on-deep" size="lg">
              Back to the homepage
            </ButtonLink>
          </div>
        </PageHeader>
      </PageTransition>
    </SiteChrome>
  );
}
