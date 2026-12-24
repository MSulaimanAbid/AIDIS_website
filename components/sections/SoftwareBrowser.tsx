"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { WindowBar } from "@/components/ui/Window";
import { cn } from "@/lib/cn";
import { ProjectIcon, ProjectWindowBody, type BrowserProject } from "./ProjectWindow";

/**
 * "Browse our software" (concept video), from 1024px: a retro desktop with a menu bar, a PROJECTS
 * window listing all six projects and, beside it, one open project window. Choosing another
 * project closes the current window and opens the new one in its place: one project at a time.
 *
 * Accessibility: the list is a vertical tab list (arrow keys, Home and End move between projects
 * and open them); the open window is the tab panel.
 */
export function SoftwareBrowser({ projects }: { projects: readonly BrowserProject[] }) {
  const [front, setFront] = useState<string | undefined>(projects[0]?.slug);
  const tabs = useRef<Array<HTMLButtonElement | null>>([]);
  const current = projects.find((p) => p.slug === front);

  const open = (slug: string) => setFront(slug);

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const last = projects.length - 1;
    const next =
      e.key === "ArrowDown" || e.key === "ArrowRight"
        ? i === last
          ? 0
          : i + 1
        : e.key === "ArrowUp" || e.key === "ArrowLeft"
          ? i === 0
            ? last
            : i - 1
          : e.key === "Home"
            ? 0
            : e.key === "End"
              ? last
              : -1;
    if (next < 0) return;
    e.preventDefault();
    open(projects[next].slug);
    tabs.current[next]?.focus();
  };

  return (
    <div className="window on-deep shadow-px-lg">
      {/* Menu bar of the retro desktop: decoration. */}
      <div
        aria-hidden="true"
        className="flex items-center justify-between gap-6 border-b-2 border-outline bg-cream px-4 py-1.5 pixel text-pixel text-cream-ink"
      >
        <span className="flex items-center gap-6">
          <span className="flex items-center gap-2">
            <span className="size-2.5 rounded-full bg-cream-ink" />
            AIDIS
          </span>
          <span>File</span>
          <span>Edit</span>
          <span>View</span>
          <span>Special</span>
        </span>
        <span>Projects</span>
      </div>

      <div className="screen-grid grid grid-cols-[17rem_minmax(0,1fr)] items-start gap-8 p-6 xl:grid-cols-[18rem_minmax(0,1fr)] xl:gap-10 xl:p-8">
        <div className="window on-cream">
          <WindowBar label="Projects" />
          <div
            role="tablist"
            aria-orientation="vertical"
            aria-label="Projects"
            className="flex flex-col gap-1 p-2"
          >
            {projects.map((p, i) => {
              const selected = p.slug === front;
              return (
                <button
                  key={p.slug}
                  ref={(el) => {
                    tabs.current[i] = el;
                  }}
                  type="button"
                  role="tab"
                  id={`project-tab-${p.slug}`}
                  aria-selected={selected}
                  aria-controls="project-window"
                  tabIndex={selected ? 0 : -1}
                  onClick={() => open(p.slug)}
                  onKeyDown={(e) => onKeyDown(e, i)}
                  className={cn(
                    "flex min-h-14 w-full items-center gap-3 border-2 px-2 py-2 text-left transition-colors duration-100",
                    selected
                      ? "border-outline bg-titlebar text-cream"
                      : "border-transparent text-ink hover:border-outline hover:bg-overlay",
                  )}
                >
                  <ProjectIcon name={p.icon} />
                  <span className="min-w-0">
                    <span className="block text-small leading-5 font-bold">{p.title}</span>
                    <span
                      className={cn(
                        "block font-mono text-[0.6875rem] leading-4",
                        selected ? "text-cream" : "text-faint",
                      )}
                    >
                      {p.statusLabel}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* The one open window; `key` remounts it so each newly opened project pops in. */}
        <div className="min-h-[34rem]">
          {current && (
            <div
              key={current.slug}
              role="tabpanel"
              id="project-window"
              aria-labelledby={`project-tab-${current.slug}`}
              className="window popup-in on-panel"
            >
              <WindowBar label={current.title} />
              <ProjectWindowBody project={current} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
