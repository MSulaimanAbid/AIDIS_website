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
  /** The homepage headline. */
  headline: "Your Business. Smarter with AI.",
  summary:
    "AIDIS is a technology studio based in Pakistan. We work with startups, online retailers and growing businesses to simplify daily operations, make sense of their data and build software around the way their teams work.",
  email: "aidataintelligencestudio@gmail.com",
  tools: ["Python", "FastAPI", "Flask", "SQL", "Docker", "Next.js", "Power BI"],
} as const;

export type NavItem = { href: string; label: string };

/** Primary navigation, centred in the header (Dec 2026 brief: Home / About / Services / Work). */
export const primaryNav: readonly NavItem[] = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About" },
  { href: "/services", label: "Services" },
  { href: "/work", label: "Work" },
];

/** The single primary action used across the site. */
export const primaryAction: NavItem = { href: "/contact", label: "Discuss a project" };

/** Footer company links; Privacy sits in the footer's bottom bar. */
export const footerCompanyNav: readonly NavItem[] = [
  { href: "/work", label: "Work" },
  { href: "/about", label: "About AIDIS" },
  { href: "/contact", label: "Contact" },
];
