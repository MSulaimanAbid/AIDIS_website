import Link from "next/link";
import { Stage } from "@/components/layout/Stage";
import { ButtonLink } from "@/components/ui/Button";
import { OffscreenPause } from "@/components/motion/OffscreenPause";
import { HeroVisual } from "@/components/visuals/HeroVisual";
import { serviceHref, services } from "@/content/services";
import { primaryAction } from "@/lib/site";

/**
 * The five services as a quiet line along the bottom of the first screen, with purple dots between
 * them. With `linked` (homepage and Services page) each name links to its service page and a glass
 * capsule fades in behind it on hover or focus (globals.css .cap-link); without it, plain text.
 */
export function CapabilityLine({ linked = false }: { linked?: boolean }) {
  const dot = (
    <span
      aria-hidden="true"
      className="mx-2 hidden size-1 shrink-0 rounded-full bg-lavender/60 lg:inline-block"
    />
  );
  if (linked) {
    return (
      <nav aria-label="Choose a service" className="animate-fade [animation-delay:400ms]">
        <ul className="flex flex-wrap items-center justify-center gap-2 text-sm leading-5 lg:gap-0">
          {services.map((s, i) => (
            <li key={s.slug} className="flex items-center">
              {i > 0 && dot}
              <Link href={serviceHref(s.slug)} className="cap-link">
                {s.title}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    );
  }
  return (
    <p className="hidden animate-fade text-center text-sm leading-5 text-on-night-muted [animation-delay:500ms] lg:block">
      <span className="sr-only">Our services: </span>
      {services.map((s, i) => (
        <span key={s.slug} className="whitespace-nowrap">
          {i > 0 && (
            <span
              aria-hidden="true"
              className="mx-3 inline-block size-1 rounded-full bg-lavender/60 align-middle lg:mx-4"
            />
          )}
          {s.title}
        </span>
      ))}
    </p>
  );
}

function Backdrop() {
  return (
    <div
      aria-hidden="true"
      className="hero-backdrop pointer-events-none absolute inset-0 -z-10 overflow-hidden"
    >
      {/* Parallax (ParallaxLayers): sinks 20px over the first screen, leans 8px from the pointer. */}
      <div
        className="hero-glow"
        data-side="left"
        data-parallax="screen"
        data-parallax-depth="20"
        data-parallax-mouse="8"
      />
      <div
        className="hero-glow"
        data-side="right"
        data-parallax="screen"
        data-parallax-depth="15"
        data-parallax-mouse="6"
      />
    </div>
  );
}

/**
 * Homepage first screen (Clotra-direction brief): one centred message on near-black, purple light
 * drifting at the edges and a glowing horizon arc carrying a small network of data points. No
 * dashboards, statistics or logos — the headline carries the screen.
 */
export function Hero() {
  return (
    <Stage
      labelledBy="hero-title"
      arc
      arcContent={<HeroVisual />}
      backdrop={<Backdrop />}
      footer={<CapabilityLine linked />}
      className="hero-stage [--arc-rise:6rem] md:[--arc-rise:10rem] lg:[--arc-rise:clamp(9rem,27svh,15rem)]"
      innerClassName="pb-36 md:pb-48 lg:pb-8"
    >
      <div className="stage-stagger mx-auto flex max-w-4xl flex-col items-center gap-7 text-center lg:-mt-[15svh]">
        <h1
          id="hero-title"
          className="text-[min(2.75rem,11.25vw)] leading-[1.05] font-medium tracking-[-0.035em] sm:text-display md:text-[4.5rem] md:leading-[1.04] xl:text-hero"
        >
          {/* Each line rises from behind a mask (globals.css .reveal-line). */}
          <span className="reveal-line">
            <span className="mx-auto w-fit text-sheen-x">Your Business.</span>
          </span>
          <span className="reveal-line">
            <span className="mx-auto w-fit text-sheen-x">Smarter with AI.</span>
          </span>
        </h1>
        <p className="max-w-xl text-body text-on-night-muted md:text-lead">
          We build intelligent software, automate business operations and turn scattered data into
          insights your team can use.
        </p>
        <div className="flex w-full flex-col gap-3 pt-2 sm:w-auto sm:flex-row sm:gap-4">
          <ButtonLink href={primaryAction.href} variant="primary" size="lg" data-magnetic>
            {primaryAction.label}
          </ButtonLink>
          <ButtonLink href="#services" variant="secondary" size="lg">
            Explore what we do
          </ButtonLink>
        </div>
      </div>
      {/* The arc's travelling points and the drifting glows stop while the hero is off screen. */}
      <OffscreenPause selector=".hero-stage" />
    </Stage>
  );
}
