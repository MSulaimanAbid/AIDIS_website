import { Window } from "@/components/ui/Window";
import { projectVisuals } from "@/components/visuals/ProjectVisuals";
import { projectHref, projectStatusLabel, projects } from "@/content/projects";
import { getService } from "@/content/services";
import { cn } from "@/lib/cn";
import { ProjectWindowBody, projectIcons, type BrowserProject } from "./ProjectWindow";
import { SoftwareBrowser } from "./SoftwareBrowser";

/** Every project for the library: published prototypes with their preview, named ones by status. */
export function libraryProjects(): BrowserProject[] {
  return projects.map((p) => {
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
 */
export function ProjectLibrary({ className }: { className?: string }) {
  const items = libraryProjects();
  return (
    <div className={className}>
      <div className="hidden lg:block">
        <SoftwareBrowser projects={items} />
      </div>
      <ul className={cn("grid grid-cols-[minmax(0,1fr)] gap-6 md:grid-cols-2 lg:hidden")}>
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
