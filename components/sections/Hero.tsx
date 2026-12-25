import { Stage } from "@/components/layout/Stage";
import { HeaderActions, splits } from "@/components/sections/PageHeader";
import { ButtonLink } from "@/components/ui/Button";
import { RetroComputer } from "@/components/visuals/RetroComputer";
import { primaryAction, site } from "@/lib/site";

/**
 * Homepage first screen (concept video): the "AIDIS" pixel tag and the studio name, the heavy
 * headline with its purple drop shadow, one sentence on what AIDIS builds, the tagline typed after
 * a prompt with a blinking cursor, then "Explore our work" and the primary "Start a project". The
 * retro computer sits right from 1024px; below that it follows the actions, sized to the space
 * left in the full-screen hero (globals.css .hero-screen).
 */
export function Hero() {
  return (
    <Stage labelledBy="hero-title" fullScreen className="screen-grid overflow-hidden">
      {/* The same grid, gaps and spacing as the other full-screen heroes (PageHeader). */}
      <div
        className={`hero-grid grid grid-cols-[minmax(0,1fr)] gap-8 md:gap-12 lg:items-center lg:gap-12 xl:gap-16 ${splits.balanced}`}
      >
        <div className="stage-stagger flex min-w-0 flex-col items-start gap-5 md:gap-6">
          <p className="flex flex-wrap items-center gap-x-3 gap-y-2 pixel text-pixel text-lavender">
            <span className="bg-lavender-fill px-2 py-1 font-display text-base leading-5 tracking-wide text-lavender-ink normal-case">
              {site.name}
            </span>
            <span>{site.fullName}</span>
          </p>
          <h1 id="hero-title" className="hero-title text-ink">
            {/* "We build / intelligent / software." on three lines from 768px. */}
            {site.headline
              .split(" ")
              .reduce<string[]>((lines, word, i) => {
                if (i === 0) return [word];
                if (i === 1) return [`${lines[0]} ${word}`];
                return [...lines, word];
              }, [])
              .map((line) => (
                <span key={line} className="md:block">
                  {line}{" "}
                </span>
              ))}
          </h1>
          <p className="hero-lead text-lead text-muted xl:text-lead-lg">
            AIDIS builds AI assistants, internal tools, websites, dashboards and automations for
            startups, online retailers and growing businesses in Pakistan.
          </p>
          {/* The official tagline, typed after a prompt (the footer repeats it). */}
          <p className="pixel text-pixel text-muted">
            <span aria-hidden="true" className="text-lavender">
              &gt;{" "}
            </span>
            {site.tagline}
            <span aria-hidden="true" className="cursor-block" />
          </p>
          <HeaderActions>
            <ButtonLink href="#work" variant="secondary" size="lg">
              Explore our work
            </ButtonLink>
            <ButtonLink href={primaryAction.href} variant="primary" size="lg" arrow data-magnetic>
              {primaryAction.label}
            </ButtonLink>
          </HeaderActions>
        </div>
        {/* Below 1024px the computer fills the space left under the actions (globals.css). */}
        <div className="hero-visual min-w-0 animate-rise [animation-delay:180ms]">
          <div
            data-parallax="media"
            data-parallax-depth="10"
            className="hero-pc mx-auto w-full max-w-[36rem]"
          >
            <RetroComputer />
          </div>
        </div>
      </div>
    </Stage>
  );
}
