/**
 * @file Company facts and site-wide navigation.
 *
 * Why it exists: one source for the studio's name, tagline, contact email and
 * the header/footer links, so pages never hard-code them. Approved company
 * facts only (source: AIDIS Company Profile).
 */

/**
 * Approved company facts (source: AIDIS Company Profile). Do not add facts here that are not in an
 * approved document.
 */
export const site = {
  name: "AIDIS",
  fullName: "AI & Data Intelligence Studio",
  location: "Pakistan",
  /** The official brand tagline (company profile). */
  tagline: "Smart Decisions. Smart Solutions.",
  /** The homepage headline (concept video, client decision 24 Dec 2026). */
  headline: "We build intelligent software.",
  summary:
    "AIDIS is a technology studio based in Pakistan. We work with startups, online retailers and growing businesses to simplify daily operations, make sense of their data and build software around the way their teams work.",
  email: "aidataintelligencestudio@gmail.com",
  tools: ["Python", "FastAPI", "Flask", "SQL", "Docker", "Next.js", "Power BI"],
} as const;

/** One navigation link. */
export type NavItem = { href: string; label: string };

/**
 * Primary navigation, centred in the header: Home / About / Services / Work. Contact left the bar
 * on 24 Dec 2026; the inquiry page is reached through the "Start a project" action (and the footer).
 */
export const primaryNav: readonly NavItem[] = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About" },
  { href: "/services", label: "Services" },
  { href: "/work", label: "Work" },
];

/** The single primary action used across the site. */
export const primaryAction: NavItem = { href: "/contact", label: "Start a project" };

/** Footer company links; Privacy sits in the footer's bottom bar. */
export const footerCompanyNav: readonly NavItem[] = [
  { href: "/work", label: "Work" },
  { href: "/about", label: "About AIDIS" },
  { href: "/contact", label: "Contact" },
];
