/**
 * @file The site-wide footer.
 *
 * What it does: renders the studio block, the Services, Company and Contact columns, and a
 * bottom bar with the copyright year and the privacy link.
 *
 * Why it exists: one footer shared by every public page, built from the same content and site
 * settings as the rest of the site so links never drift.
 */
import { cacheLife } from "next/cache";
import Link from "next/link";
import { EmailText } from "@/components/ui/EmailText";
import { Icon } from "@/components/ui/Icon";
import { serviceHref, services } from "@/content/services";
import { footerCompanyNav, site } from "@/lib/site";
import { Logo } from "./Logo";

/**
 * Cached so the page stays prerendered (Cache Components forbids uncached `new Date()`).
 *
 * Input: none.
 * Output: the current year as text, e.g. "2026".
 *
 * Why: the copyright year must update on its own, but reading the date uncached would make the
 * whole page dynamic. Caching it for days keeps the page static.
 */
async function CopyrightYear() {
  "use cache";
  cacheLife("days");
  return <>{new Date().getFullYear()}</>;
}

// 44px rows so every link is easy to tap.
const footerLink =
  "inline-flex min-h-11 items-center text-muted transition-colors duration-150 hover:text-lavender";

// Shared style for the small pixel-font column headings.
const columnTitle = "pixel text-pixel text-lavender";

/**
 * Site footer (concept video end card): deep purple on the pixel grid with a purple top rule. The
 * studio block (logo, full name, tagline in pixel capitals), then Services, Company and Contact;
 * four columns from 1024px, two from 640px, one below. The bottom bar holds the copyright and the
 * privacy notice.
 *
 * Input: none (no props).
 * Output: the <footer> element.
 *
 * Why: gives every page the same way to reach services, company pages and contact details.
 */
export function Footer() {
  return (
    <footer className="screen-grid border-t-2 border-rule on-deep">
      <div className="container-site grid gap-x-8 gap-y-12 py-16 sm:grid-cols-2 md:py-20 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,0.8fr)_minmax(0,1.3fr)] lg:gap-x-12">
        <div
          // Studio block: logo, one-line description and tagline.
          className="flex flex-col items-start gap-4"
        >
          <Logo />
          <p className="max-w-xs text-muted">
            A technology studio for startups, online retailers and growing businesses.
          </p>
          <p className="pixel text-pixel text-cream">{site.tagline}</p>
        </div>

        <nav
          // Services column, built from the services content so it always matches the pages.
          aria-labelledby="footer-services"
        >
          <h2 id="footer-services" className={columnTitle}>
            Services
          </h2>
          <ul className="mt-2">
            {services.map((s) => (
              <li key={s.slug}>
                <Link href={serviceHref(s.slug)} className={footerLink}>
                  {s.title}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav
          // Company column, built from the shared site settings.
          aria-labelledby="footer-company"
        >
          <h2 id="footer-company" className={columnTitle}>
            Company
          </h2>
          <ul className="mt-2">
            {footerCompanyNav.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className={footerLink}>
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div
        // Contact column: email link and location.
        >
          <h2 className={columnTitle}>Contact</h2>
          <ul className="mt-2">
            <li>
              <a
                // overflow-wrap:anywhere lets a long email break instead of overflowing.

                href={`mailto:${site.email}`}
                className={`${footerLink} gap-2 [overflow-wrap:anywhere]`}
              >
                <Icon name="mail" className="size-4.5 shrink-0" />
                <EmailText email={site.email} />
              </a>
            </li>
            <li className="inline-flex min-h-11 items-center gap-2 text-muted">
              <Icon name="map-pin" className="size-4.5 shrink-0" />
              Based in {site.location}
            </li>
          </ul>
        </div>
      </div>

      <div
        // Bottom bar: copyright and privacy link.
        className="border-t-2 border-outline bg-night"
      >
        <div className="container-site flex flex-col gap-1 py-4 text-small text-faint sm:flex-row sm:items-center sm:justify-between">
          <p className="py-3">
            © <CopyrightYear /> {site.name} — {site.fullName}
          </p>
          <Link href="/privacy" className={`${footerLink} self-start sm:self-auto`}>
            Privacy notice
          </Link>
        </div>
      </div>
    </footer>
  );
}
