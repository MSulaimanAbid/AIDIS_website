import { cacheLife } from "next/cache";
import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { serviceHref, services } from "@/content/services";
import { footerCompanyNav, site } from "@/lib/site";
import { Logo } from "./Logo";
import { EmailText } from "@/components/ui/EmailText";

/** Cached so the page stays prerendered (Cache Components forbids uncached `new Date()`). */
async function CopyrightYear() {
  "use cache";
  cacheLife("days");
  return <>{new Date().getFullYear()}</>;
}

// Phones also get a 44px minimum width, so short links ("Work") stay easy to tap.
const footerLink =
  "inline-flex min-h-11 items-center text-on-night-muted transition-colors duration-160 hover:text-white max-md:min-w-11 max-md:py-1.5 max-md:leading-6";

/**
 * Site footer. Phones (below 768px, mobile brief): tighter padding, and the Services and Company
 * lists side by side between the studio block and the contact details, so the footer stays short
 * (under 360px Services takes the wider column, so the service names still fit).
 * From 768px the layout is unchanged.
 */
export function Footer() {
  return (
    <footer className="relative isolate overflow-hidden border-t border-white/8 bg-night-900 text-white [--focus-gap:var(--color-night-900)]">
      <div className="container-site grid grid-cols-2 gap-x-6 gap-y-10 py-12 max-[22.5rem]:grid-cols-[3fr_2fr] md:gap-12 md:py-20 xl:grid-cols-[1.25fr_1fr_0.75fr_1.45fr]">
        <div className="flex flex-col gap-5 max-md:col-span-2">
          <Logo />
          <p className="max-w-sm text-label text-on-night-muted">
            A technology studio for startups, online retailers and growing businesses.
          </p>
          <p className="text-label font-semibold text-lavender">{site.supportingTagline}</p>
        </div>

        <nav aria-labelledby="footer-services">
          <h2 id="footer-services" className="text-label font-semibold text-white">
            Services
          </h2>
          <ul className="mt-3">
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
          <h2 id="footer-company" className="text-label font-semibold text-white">
            Company
          </h2>
          <ul className="mt-3">
            {footerCompanyNav.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className={footerLink}>
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="max-md:col-span-2">
          <h2 className="text-label font-semibold text-white">Contact</h2>
          <ul className="mt-3 flex flex-col gap-1">
            <li>
              <a
                href={`mailto:${site.email}`}
                className={`${footerLink} gap-2 text-label [overflow-wrap:anywhere] xl:whitespace-nowrap`}
              >
                <Icon name="mail" className="size-4 shrink-0" />
                <EmailText email={site.email} />
              </a>
            </li>
            <li className="inline-flex min-h-11 items-center gap-2 text-on-night-muted">
              <Icon name="map-pin" className="size-4 shrink-0" />
              Based in {site.location}
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="container-site flex flex-col gap-2 py-6 text-sm leading-5 text-on-night-muted sm:flex-row sm:justify-between">
          <p>
            © <CopyrightYear /> {site.name} — {site.fullName}
          </p>
          <p>{site.tagline}</p>
        </div>
      </div>
    </footer>
  );
}
