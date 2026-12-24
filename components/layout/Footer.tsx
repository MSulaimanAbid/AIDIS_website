import { cacheLife } from "next/cache";
import Link from "next/link";
import { EmailText } from "@/components/ui/EmailText";
import { Icon } from "@/components/ui/Icon";
import { serviceHref, services } from "@/content/services";
import { footerCompanyNav, site } from "@/lib/site";
import { Logo } from "./Logo";

/** Cached so the page stays prerendered (Cache Components forbids uncached `new Date()`). */
async function CopyrightYear() {
  "use cache";
  cacheLife("days");
  return <>{new Date().getFullYear()}</>;
}

// 44px rows so every link is easy to tap.
const footerLink =
  "inline-flex min-h-11 items-center text-muted transition-colors duration-150 hover:text-lavender";

const columnTitle = "pixel text-pixel text-lavender";

/**
 * Site footer (concept video end card): deep purple on the pixel grid with a purple top rule. The
 * studio block (logo, full name, tagline in pixel capitals), then Services, Company and Contact;
 * four columns from 1024px, two from 640px, one below. The bottom bar holds the copyright and the
 * privacy notice.
 */
export function Footer() {
  return (
    <footer className="screen-grid border-t-2 border-rule on-deep">
      <div className="container-site grid gap-x-8 gap-y-12 py-16 sm:grid-cols-2 md:py-20 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,0.8fr)_minmax(0,1.3fr)] lg:gap-x-12">
        <div className="flex flex-col items-start gap-4">
          <Logo />
          <p className="max-w-xs text-muted">
            A technology studio for startups, online retailers and growing businesses.
          </p>
          <p className="pixel text-pixel text-cream">{site.tagline}</p>
        </div>

        <nav aria-labelledby="footer-services">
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

        <nav aria-labelledby="footer-company">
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

        <div>
          <h2 className={columnTitle}>Contact</h2>
          <ul className="mt-2">
            <li>
              <a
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

      <div className="border-t-2 border-outline bg-night">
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
