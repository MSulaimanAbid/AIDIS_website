import { Stage } from "@/components/layout/Stage";
import { ButtonLink } from "@/components/ui/Button";
import { RetroComputer } from "@/components/visuals/RetroComputer";
import { primaryAction, site } from "@/lib/site";

/**
 * Homepage first screen (concept video): the "AIDIS" pixel tag and the studio name, the heavy
 * headline with its purple drop shadow, one sentence on what AIDIS builds, the tagline typed after
 * a prompt with a blinking cursor, then "Explore our work" and the primary "Start a project". The
 * retro computer sits right from 1024px, follows the actions on tablets and is hidden on phones so
 * the first screen fits.
 */
export function Hero() {
  return (
    <Stage labelledBy="hero-title" className="screen-grid overflow-hidden">
      <div className="grid grid-cols-[minmax(0,1fr)] items-center gap-10 md:gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-10 xl:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] xl:gap-16">
        <div className="stage-stagger flex min-w-0 flex-col items-start gap-6">
          <p className="flex flex-wrap items-center gap-x-3 gap-y-2 pixel text-pixel text-lavender">
            <span className="bg-lavender-fill px-2 py-1 font-display text-base leading-5 tracking-wide text-lavender-ink normal-case">
              {site.name}
            </span>
            <span>{site.fullName}</span>
          </p>
          <h1 id="hero-title" className="text-display text-ink">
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
          <p className="max-w-[36rem] text-lead text-muted xl:text-lead-lg">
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
          <div className="flex w-full flex-col items-stretch gap-4 pt-2 sm:w-auto sm:flex-row sm:items-center sm:gap-5">
            <ButtonLink href="#work" variant="secondary" size="lg">
              Explore our work
            </ButtonLink>
            <ButtonLink href={primaryAction.href} variant="primary" size="lg" arrow data-magnetic>
              {primaryAction.label}
            </ButtonLink>
          </div>
        </div>
        <div className="min-w-0 animate-rise [animation-delay:180ms] max-md:hidden">
          {/* Smaller below 1024px so the whole first screen fits on tablets; hidden on phones. */}
          <div
            data-parallax="media"
            data-parallax-depth="10"
            className="mx-auto max-w-[18rem] md:max-w-[24rem] lg:max-w-[36rem]"
          >
            <RetroComputer />
          </div>
        </div>
      </div>
    </Stage>
  );
}
