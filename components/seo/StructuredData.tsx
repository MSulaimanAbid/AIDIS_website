/**
 * @file Structured data (schema.org JSON-LD) describing AIDIS for search engines.
 *
 * What it does: renders one <script type="application/ld+json"> with an Organization and a
 * WebSite entry, built only from the facts in lib/site.ts (name, full name, tagline, summary,
 * contact email, country) and the supplied logo.
 *
 * Why it exists: lets search engines read the organisation's name, logo and contact address
 * reliably. Nothing is added that the site does not already state (no ratings, reviews,
 * addresses or opening hours).
 */
import { siteOrigin } from "@/lib/metadata";
import { site } from "@/lib/site";

/**
 * Builds the JSON-LD graph for the site.
 *
 * Input: none (reads lib/site.ts and the site origin).
 * Output: a plain object ready to be serialised as JSON-LD.
 *
 * Why: kept separate from the component so it can be unit tested.
 */
export function organizationGraph() {
  const url = new URL("/", siteOrigin).toString();
  // Stable ids let the WebSite entry point at the Organization entry.
  const orgId = `${url}#organization`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": orgId,
        name: site.name,
        alternateName: site.fullName,
        url,
        logo: new URL("/brand/aidis-logo.jpeg", siteOrigin).toString(),
        slogan: site.tagline,
        description: site.summary,
        email: site.email,
        areaServed: site.location,
        contactPoint: { "@type": "ContactPoint", contactType: "sales", email: site.email },
      },
      {
        "@type": "WebSite",
        "@id": `${url}#website`,
        url,
        name: `${site.name} — ${site.fullName}`,
        publisher: { "@id": orgId },
        inLanguage: "en",
      },
    ],
  };
}

/**
 * Renders the structured data script.
 *
 * Input: none.
 * Output: a JSON-LD <script> element (not visible on the page).
 *
 * Why: placed on the homepage, where search engines look for organisation details.
 */
export function StructuredData() {
  // Escape "<" so the JSON can never close the <script> element early.
  const json = JSON.stringify(organizationGraph()).replace(/</g, "\\u003c");
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}
