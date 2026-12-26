/**
 * @file Navigation journey and page-transition tagging.
 *
 * What it does: lists the five journey pages and turns a route change into
 * view-transition type strings (and back again).
 *
 * Why it exists: the hero buttons, the page transition and the app-switch
 * animation all need to agree on which page is which.
 *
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

/** One page in the journey. */
export type JourneyPage = {
  /** Identifier used in transition types, e.g. "about" in "to-about". */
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
 *
 * Input: `pathname`, e.g. "/about". Output: its position in journeyPages, or -1.
 * Why: lets the app switch decide whether to play and in which direction.
 */
export function appSwitchIndex(pathname: string) {
  return journeyPages.findIndex((p) => p.href === pathname);
}

/**
 * The journey page a path belongs to (`/services/automation` → Services), if any.
 *
 * Input: `path`, a path that may include a query or hash (or null/undefined).
 * Output: the matching JourneyPage, or undefined (e.g. for /privacy).
 *
 * Why: nested pages count as their section, so transitions name the right page.
 */
export function journeyPageFor(path: string | null | undefined): JourneyPage | undefined {
  if (!path) return undefined;
  // Drop any query string or hash before matching.
  const pathname = path.split(/[?#]/)[0] || "/";
  if (pathname === "/") return journeyPages[0];
  // Skip Home here, otherwise "/" would prefix-match every path.
  return journeyPages.find(
    (p) => p.href !== "/" && (pathname === p.href || pathname.startsWith(`${p.href}/`)),
  );
}

/**
 * `#catalog` and similar: scrolls within the current page.
 *
 * Input: `href`, a link target. Output: true if it is a same-page anchor.
 * Why: same-page links scroll and must not get route transition types.
 */
export function isSamePageHref(href: string) {
  return href.startsWith("#");
}

/**
 * Transition types for a route change from `from` to `to`, e.g. `["route", "from-home",
 * "to-about"]`. Pass them to `<Link transitionTypes>` or `router.push(href, { transitionTypes })`.
 *
 * Input: `from`, the current path (may be missing); `to`, the destination path.
 * Output: three type strings; pages outside the journey are named "page".
 *
 * Why: the shared transition and CSS read these types to know where the visitor is going.
 */
export function routeTransitionTypes(from: string | null | undefined, to: string): string[] {
  const source = journeyPageFor(from);
  const target = journeyPageFor(to);
  return [ROUTE_TRANSITION, `from-${source?.slug ?? "page"}`, `to-${target?.slug ?? "page"}`];
}

/** What a tagged route change means, decoded from its transition types. */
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
 *
 * Input: `types`, the transition types of the current navigation.
 * Output: `{ from, to, href }` (fields undefined for non-journey pages), or null.
 *
 * Why: the reverse of routeTransitionTypes, so the transition can show page names.
 */
export function describeRouteTransition(types: readonly string[]): RouteTransition | null {
  if (!types.includes(ROUTE_TRANSITION)) return null;
  // Finds the type with this prefix (e.g. "to-") and returns the page its slug names.
  const find = (prefix: string) => {
    const slug = types.find((t) => t.startsWith(prefix))?.slice(prefix.length);
    return journeyPages.find((p) => p.slug === slug);
  };
  const from = find("from-");
  const to = find("to-");
  return { from: from?.title, to: to?.title, href: to?.href };
}
