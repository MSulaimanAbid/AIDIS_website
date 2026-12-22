import type { ReactNode } from "react";
import { ButtonLink } from "@/components/ui/Button";
import { EmailText } from "@/components/ui/EmailText";
import { Section } from "@/components/ui/Section";
import { site } from "@/lib/site";

/**
 * Closing call to action: a contained panel lit purple from the edges, so it stands apart from the
 * near-black page and the footer below. Each page passes its own title, text and action.
 */
export function CtaPanel({
  id = "cta-title",
  eyebrow,
  title,
  text,
  action,
  showEmail = true,
  afterLightSection = false,
}: {
  id?: string;
  eyebrow?: ReactNode;
  title: ReactNode;
  text: ReactNode;
  action: { href: string; label: string };
  showEmail?: boolean;
  /** Drop the top padding when the section above has the same background, so the gap isn't doubled. */
  afterLightSection?: boolean;
}) {
  return (
    <Section
      labelledBy={id}
      className={afterLightSection ? "pt-0 pb-16 md:pt-0 md:pb-20" : "py-16 md:py-20"}
    >
      <div className="relative isolate overflow-hidden rounded-panel border border-white/8 on-night stage-light">
        <div className="grid gap-8 p-6 max-[22.5rem]:p-5 sm:p-8 md:p-12 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end lg:gap-16 lg:p-16">
          <div className="flex flex-col gap-4">
            {eyebrow && (
              <p className="text-sm leading-5 font-semibold tracking-[0.08em] text-lavender uppercase">
                {eyebrow}
              </p>
            )}
            <h2 id={id} className="measure text-title-sm font-medium text-balance md:text-title">
              {/* Lifts out of a mask as the panel scrolls in, like section headings (RevealObserver). */}
              <span className="reveal-mask">
                <span data-reveal-line className="block">
                  {title}
                </span>
              </span>
            </h2>
            <div className="measure text-body text-on-night-muted md:text-lead">{text}</div>
          </div>
          <div className="flex flex-col gap-4 lg:items-end">
            <ButtonLink
              href={action.href}
              variant="primary-on-deep"
              size="lg"
              arrow
              className="w-full max-[22.5rem]:px-4 sm:w-auto"
            >
              {action.label}
            </ButtonLink>
            {showEmail && (
              <p className="text-label text-on-night-muted max-sm:flex max-sm:flex-col max-sm:gap-0 lg:text-right">
                or email{" "}
                <a
                  href={`mailto:${site.email}`}
                  className="font-semibold [overflow-wrap:anywhere] text-lavender underline decoration-lavender/50 underline-offset-4 hover:decoration-lavender max-sm:inline-flex max-sm:min-h-11 max-sm:items-center max-sm:self-start"
                >
                  <EmailText email={site.email} />
                </a>
              </p>
            )}
          </div>
        </div>
      </div>
    </Section>
  );
}
