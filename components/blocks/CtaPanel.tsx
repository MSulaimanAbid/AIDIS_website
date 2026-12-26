/**
 * @file The closing call-to-action block at the end of public pages.
 *
 * What it does: renders a title, supporting text, a primary button and
 * (optionally) the studio email, in one of three visual treatments.
 *
 * Why it exists: every page ends by inviting the visitor to get in touch;
 * one shared block keeps that consistent while the variants stop all pages
 * from ending the same way.
 */
import type { ReactNode } from "react";
import { ButtonLink } from "@/components/ui/Button";
import { EmailText } from "@/components/ui/EmailText";
import { Eyebrow, Section } from "@/components/ui/Section";
import { Window } from "@/components/ui/Window";
import { cn } from "@/lib/cn";
import { site } from "@/lib/site";

/**
 * Closing call to action. Each page passes its own title, text and action, and one of three
 * treatments, so the pages do not all end the same way:
 *   - `band`: a full-width deep-purple band on the screen grid;
 *   - `panel`: a cream retro window inside the content column (Work, projects, About);
 *   - `row`: a quiet row under a pixel rule (Services, service pages).
 *
 * Input: `id` (heading id used for aria-labelledby), `variant`, optional `eyebrow`,
 * `title`, `text`, `action` ({ href, label }) and `showEmail` (default true).
 * Output: a labelled section containing the CTA in the chosen treatment.
 *
 * Why: gives every page a clear next step without repeating the markup.
 */
export function CtaPanel({
  id = "cta-title",
  variant = "panel",
  eyebrow,
  title,
  text,
  action,
  showEmail = true,
}: {
  id?: string;
  variant?: "band" | "panel" | "row";
  eyebrow?: ReactNode;
  title: ReactNode;
  text: ReactNode;
  action: { href: string; label: string };
  showEmail?: boolean;
  /** Accepted for older callers; the section rhythm already avoids doubled gaps. */
  afterLightSection?: boolean;
}) {
  const row = variant === "row";
  // The shared content (copy on the left, button and email on the right) used by every variant.
  const body = (
    <div
      className={cn(
        "grid gap-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end lg:gap-16",
        // The quiet row centres the button against the copy instead of bottom-aligning it.
        row && "lg:items-center",
      )}
    >
      <div className="flex flex-col gap-4">
        {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
        <h2 id={id} className="max-w-[36rem] text-h2 text-ink">
          {title}
        </h2>
        <div className="measure text-body text-muted md:text-lead">{text}</div>
      </div>
      <div className="flex flex-col items-start gap-2 lg:items-end">
        <ButtonLink href={action.href} variant="primary" size="lg">
          {action.label}
        </ButtonLink>
        {showEmail && (
          <p className="text-small text-muted max-sm:flex max-sm:flex-col lg:text-right">
            or email{" "}
            <a
              // overflow-wrap:anywhere lets the long address break on narrow phones.
              href={`mailto:${site.email}`}
              className="inline-flex min-h-11 items-center font-medium [overflow-wrap:anywhere] text-lavender underline decoration-lavender/40 underline-offset-4 transition-colors duration-150 hover:text-ink"
            >
              <EmailText email={site.email} />
            </a>
          </p>
        )}
      </div>
    </div>
  );

  // The band is full-width, so it uses its own section instead of the column-bound Section.
  if (variant === "band") {
    return (
      <section aria-labelledby={id} className="screen-grid border-y-2 border-rule on-deep">
        <div className="container-site py-16 md:py-20 lg:py-24" data-reveal="">
          {body}
        </div>
      </section>
    );
  }

  return (
    <Section labelledBy={id}>
      {row ? (
        <div className="border-t-2 border-rule pt-10 md:pt-12">{body}</div>
      ) : (
        <Window label="Next_step.exe" className="shadow-px-lg" bodyClassName="p-6 sm:p-8 md:p-12">
          {body}
        </Window>
      )}
    </Section>
  );
}
