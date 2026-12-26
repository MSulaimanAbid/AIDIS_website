/**
 * The site journey (navigation brief, 26 Dec 2026): Home → About → Services → Work → Project
 * inquiry. Hero actions do one of two things:
 *
 * - same-page: scroll to a section of the current page (a plain `#id` link; no navigation, no
 *   transition). Reduced motion turns the smooth scroll off (globals.css).
 * - page-to-page: follow a route, tagged with transition types that name where the visitor comes
 *   from and where they go, so one shared transition (components/motion/PageTransition.tsx) can
 *   read them. Types are ident-safe so CSS can also match them with
 *   `:active-view-transition-type(to-about)`.
 */

export type JourneyPage = {
  slug: string;
  title: string;
  href: string;
  /** The window title in the app-switch transition (components/motion/AppSwitch.tsx). */
  app: string;
  /** Its short dock label on phones. */
  dock: string;
};

/** The pages a route transition can name. Unknown paths (project pages, privacy) use `page`. */
export const journeyPages: readonly JourneyPage[] = [
  { slug: "home", title: "Home", href: "/", app: "HOME.EXE", dock: "Home" },
  { slug: "about", title: "About", href: "/about", app: "ABOUT.EXE", dock: "About" },
  { slug: "services", title: "Services", href: "/services", app: "SERVICES.EXE", dock: "Services" },
  { slug: "work", title: "Work", href: "/work", app: "WORK.EXE", dock: "Work" },
  // The inquiry page's own window is "New_project.exe".
  {
    slug: "project-inquiry",
    title: "Project inquiry",
    href: "/contact",
    app: "NEW_PROJECT.EXE",
    dock: "Inquiry",
  },
];

/** Marks a navigation as a route change, as opposed to a same-page scroll. */
export const ROUTE_TRANSITION = "route";

/**
 * Marks a route change played by the app-switch transition (components/motion/AppSwitch.tsx),
 * which draws its own motion, so the page's fade stands aside.
 */
export const APP_SWITCH = "app-switch";

/**
 * Index of the journey page shown exactly at `pathname` (not nested pages), or -1. The app switch
 * plays only between these five pages.
 */
export function appSwitchIndex(pathname: string) {
  return journeyPages.findIndex((p) => p.href === pathname);
}

/** The journey page a path belongs to (`/services/automation` → Services), if any. */
export function journeyPageFor(path: string | null | undefined): JourneyPage | undefined {
  if (!path) return undefined;
  const pathname = path.split(/[?#]/)[0] || "/";
  if (pathname === "/") return journeyPages[0];
  return journeyPages.find(
    (p) => p.href !== "/" && (pathname === p.href || pathname.startsWith(`${p.href}/`)),
  );
}

/** `#catalog` and similar: scrolls within the current page. */
export function isSamePageHref(href: string) {
  return href.startsWith("#");
}

/**
 * Transition types for a route change from `from` to `to`, e.g. `["route", "from-home",
 * "to-about"]`. Pass them to `<Link transitionTypes>` or `router.push(href, { transitionTypes })`.
 */
export function routeTransitionTypes(from: string | null | undefined, to: string): string[] {
  const source = journeyPageFor(from);
  const target = journeyPageFor(to);
  return [ROUTE_TRANSITION, `from-${source?.slug ?? "page"}`, `to-${target?.slug ?? "page"}`];
}

export type RouteTransition = {
  /** Title of the page being left, e.g. "Home" (undefined when it is not a journey page). */
  from?: string;
  /** Title of the destination page, e.g. "About". */
  to?: string;
  /** Destination route, e.g. "/about". */
  href?: string;
};

/**
 * Reads the types a navigation carried (React passes them to `<ViewTransition>` callbacks) back
 * into the titles and route the shared page transition needs. `null` for anything that is not a
 * tagged route change.
 */
export function describeRouteTransition(types: readonly string[]): RouteTransition | null {
  if (!types.includes(ROUTE_TRANSITION)) return null;
  const find = (prefix: string) => {
    const slug = types.find((t) => t.startsWith(prefix))?.slice(prefix.length);
    return journeyPages.find((p) => p.slug === slug);
  };
  const from = find("from-");
  const to = find("to-");
  return { from: from?.title, to: to?.title, href: to?.href };
}
