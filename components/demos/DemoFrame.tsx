import type { ReactNode, Ref } from "react";
import { StatusLabel } from "@/components/ui/StatusLabel";
import { cn } from "@/lib/cn";

/**
 * Shared shell for every interactive demo: the "Sample data" label stays visible in every state
 * (roadmap §5.3), and the footer states that nothing leaves the browser.
 */
export function DemoFrame({
  demo,
  titleId,
  title,
  headingLevel: H = "h2",
  headingRef,
  description,
  children,
  footer,
  className,
}: {
  /** Analytics name for demo_open (a slug, never user data). */
  demo: string;
  titleId: string;
  title: string;
  headingLevel?: "h2" | "h3";
  headingRef?: Ref<HTMLHeadingElement>;
  description: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
}) {
  return (
    <section
      data-demo={demo}
      aria-labelledby={titleId}
      className={cn("rounded-card border border-line bg-surface text-ink shadow-sm", className)}
    >
      <div className="border-b border-line p-5 md:p-6">
        <div className="flex flex-wrap gap-2">
          <StatusLabel tone="brand">Sample data</StatusLabel>
          <StatusLabel>Fictional prototype</StatusLabel>
        </div>
        <H
          id={titleId}
          ref={headingRef}
          tabIndex={headingRef ? -1 : undefined}
          className="mt-3 text-subtitle font-semibold text-white focus:outline-none"
        >
          {title}
        </H>
        <div className="mt-1 text-label text-muted">{description}</div>
      </div>
      <div className="p-5 md:p-6">{children}</div>
      <div className="flex flex-col gap-3 rounded-b-card border-t border-line bg-lavender-50 p-5 text-sm leading-5 text-muted md:px-6">
        {footer}
        <p>Runs entirely in your browser. Nothing you do here is sent to AIDIS.</p>
      </div>
    </section>
  );
}
