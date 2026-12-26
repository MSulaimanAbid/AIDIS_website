/**
 * @file Shared pieces of the project library windows.
 *
 * What it does: defines the `BrowserProject` data shape, the icon per project,
 * the pixel icon tile and the contents of one project window.
 *
 * Why it exists: both the desktop browser and the stacked mobile list show
 * the same window contents, so they share these parts.
 */
import type { ReactNode } from "react";
import { ButtonLink, TextLink } from "@/components/ui/Button";
import { Icon, type IconName } from "@/components/ui/Icon";
import { StatusLabel } from "@/components/ui/StatusLabel";

/** One entry of the "Browse our software" desktop, built on the server from content/projects. */
export type BrowserProject = {
  slug: string;
  title: string;
  kind: "published" | "named";
  statusLabel: string;
  icon: IconName;
  /** Published projects only. */
  serviceTitle?: string;
  summary?: string;
  problem?: string;
  demoHref?: string;
  pageHref?: string;
  visual?: ReactNode;
};

/** Project icons for the desktop list (decorative). */
export const projectIcons: Record<string, IconName> = {
  scenthunt: "sparkles",
  bookflow: "file",
  "retail-analytics": "chart",
  "job-skill-gap-analyzer": "search",
  sentinel: "shield",
  "aiops-monitoring": "target",
};

/**
 * The pixel icon tile used in the project list and window headers.
 *
 * Input: `name`, the icon; optional `className` (defaults to a 36px tile, "size-9").
 * Output: an aria-hidden square containing the icon.
 *
 * Why: gives each project a recognisable visual marker; decorative because the
 * project title is always shown next to it.
 */
export function ProjectIcon({ name, className }: { name: IconName; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center border-2 border-outline bg-titlebar text-cream ${className ?? "size-9"}`}
    >
      <Icon name={name} className="size-4.5" />
    </span>
  );
}

/**
 * The inside of a project window. Published prototypes show their fictional-data preview, what
 * they do, the problem they answer and the way in; projects named without approved details say so
 * and nothing more (no invented screens).
 *
 * Input: `project`, the entry to show; optional `headingId` for the h3 (so a
 * surrounding region can be labelled by it).
 * Output: the window body for a published or a name-only project.
 *
 * Why: keeps the site honest: only approved projects show details and previews.
 */
export function ProjectWindowBody({
  project: p,
  headingId,
}: {
  project: BrowserProject;
  headingId?: string;
}) {
  // Name-only projects: icon, title, status and a short note, without any details.
  if (p.kind === "named") {
    return (
      <div className="flex flex-col items-start gap-4 p-5 sm:p-6">
        <ProjectIcon name={p.icon} className="size-12" />
        <h3 id={headingId} className="text-h3 text-ink">
          {p.title}
        </h3>
        <StatusLabel tone="neutral">{p.statusLabel}</StatusLabel>
        <p className="measure text-muted">
          Details will be published here once they are approved. Until then this project is listed
          by name only.
        </p>
      </div>
    );
  }
  return (
    <div className="flex flex-col">
      {p.visual && (
        <div
          // Preview area: fixed aspect ratios on small screens, a fixed height from 1024px.
          className="relative aspect-[4/3] overflow-hidden border-b-2 border-outline bg-night sm:aspect-[16/9] lg:aspect-auto lg:h-72"
        >
          <div className="absolute inset-0">{p.visual}</div>
        </div>
      )}
      <div className="flex flex-col items-start gap-3 p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          {p.serviceTitle && <p className="pixel text-pixel text-lavender">{p.serviceTitle}</p>}
          <StatusLabel tone="brand">{p.statusLabel}</StatusLabel>
        </div>
        <h3 id={headingId} className="text-h3 text-ink">
          {p.title}
        </h3>
        <p className="measure text-muted">{p.summary}</p>
        {p.problem && (
          <p className="measure text-small text-muted">
            <span className="font-bold text-ink">Problem it solves. </span>
            {p.problem}
          </p>
        )}
        <div className="mt-2 flex flex-wrap items-center gap-x-6 gap-y-3">
          {p.demoHref && (
            <ButtonLink href={p.demoHref} variant="cream" size="sm" arrow>
              Try the prototype
            </ButtonLink>
          )}
          {p.pageHref && (
            <TextLink href={p.pageHref} standalone>
              Read about {p.title}
            </TextLink>
          )}
        </div>
      </div>
    </div>
  );
}
