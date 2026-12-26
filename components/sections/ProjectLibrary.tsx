/**
 * @file The Work page's project library.
 *
 * What it does: turns the project content into the shape the library windows
 * need, then shows a retro desktop browser on large screens and stacked
 * project windows on smaller ones.
 *
 * Why it exists: it separates preparing the project data (`libraryProjects`)
 * from the two layouts that display it.
 */
import { Window } from "@/components/ui/Window";
import { projectVisuals } from "@/components/visuals/ProjectVisuals";
import { projectHref, projectStatusLabel, projects } from "@/content/projects";
import { getService } from "@/content/services";
import { cn } from "@/lib/cn";
import { ProjectWindowBody, projectIcons, type BrowserProject } from "./ProjectWindow";
import { SoftwareBrowser } from "./SoftwareBrowser";

/**
 * Every project for the library: published prototypes with their preview, named ones by status.
 *
 * Input: none (reads `projects` from content).
 * Output: a `BrowserProject[]`; named projects carry only basic fields, published
 * ones also carry summary, problem, links and their preview visual.
 *
 * Why: the library windows need display-ready data (labels, links, icons), and
 * name-only projects must not show details that have not been approved.
 */
export function libraryProjects(): BrowserProject[] {
  return projects.map((p) => {
    // Fields every project has, whatever its kind.
    const base = {
      slug: p.slug,
      title: p.title,
      statusLabel: projectStatusLabel[p.status],
      icon: projectIcons[p.slug] ?? "layers",
    };
    if (p.kind !== "published") return { ...base, kind: "named" as const };
    const Visual = projectVisuals[p.slug];
    return {
      ...base,
      kind: "published" as const,
      serviceTitle: getService(p.relatedService)?.title,
      summary: p.summary,
      problem: p.problem,
      // Link straight to the demo section only when the project has a demo.
      demoHref: p.demo ? `${projectHref(p.slug)}#demo` : undefined,
      pageHref: projectHref(p.slug),
      visual: Visual ? <Visual /> : undefined,
    };
  });
}

/**
 * The Work page's software library (concept video "Browse our software"): from 1024px a retro
 * desktop with a PROJECTS window listing all six projects and the opened windows cascading
 * beside it. Below 1024px the published prototypes' windows stack in one or two columns; the
 * projects without approved details follow in their own labelled section on the page.
 *
 * Input: optional `className` for the wrapper.
 * Output: the desktop browser (1024px+) and the stacked window list (below 1024px).
 *
 * Why: the desktop metaphor needs a wide screen; smaller screens get a simple
 * list of the same windows instead.
 */
export function ProjectLibrary({ className }: { className?: string }) {
  const items = libraryProjects();
  return (
    <div className={className}>
      <div className="hidden lg:block">
        <SoftwareBrowser projects={items} />
      </div>
      <ul
        // Below 1024px only the published projects are shown here; named ones are listed elsewhere on the page.
        className={cn("grid grid-cols-[minmax(0,1fr)] gap-6 md:grid-cols-2 lg:hidden")}
      >
        {items
          .filter((p) => p.kind === "published")
          .map((p) => (
            <Window key={p.slug} as="li" tone="dark" label={p.title} className="self-start">
              <ProjectWindowBody project={p} />
            </Window>
          ))}
      </ul>
    </div>
  );
}
