/**
 * @file A list of plain links to other services.
 *
 * What it does: renders each service's name with a small arrow as a link to
 * its page, leaving out the current service or showing only a chosen set.
 *
 * Why it exists: service pages and other sections point visitors on to
 * related services; one component keeps those links identical everywhere.
 */
import Link from "next/link";
import { cn } from "@/lib/cn";
import { Icon } from "@/components/ui/Icon";
import { serviceHref, services, type ServiceSlug } from "@/content/services";

/**
 * Plain links to other services: the service name and a small arrow, 44px tall; one per line on
 * phones, wrapping as a row from 640px. Leaves out `exclude` (the current service). Hover turns
 * the name lavender.
 *
 * Input: optional `exclude` (slug to leave out), `only` (slugs to show, in order)
 * and `className`.
 * Output: a `<ul>` of service links.
 *
 * Why: helps visitors move between services without a heavy card layout.
 */
export function RelatedServices({
  exclude,
  only,
  className,
}: {
  exclude?: ServiceSlug;
  /** Show just these services, in this order. */
  only?: readonly ServiceSlug[];
  /** Accepted for older callers; the links carry no headings. */
  headingLevel?: "h3" | "h4";
  className?: string;
}) {
  // `only` wins and keeps its own order (unknown slugs are skipped); otherwise all but `exclude`.
  const list = only
    ? only.flatMap((slug) => services.filter((s) => s.slug === slug))
    : services.filter((s) => s.slug !== exclude);
  return (
    <ul className={cn("flex flex-col sm:flex-row sm:flex-wrap sm:gap-x-8", className)}>
      {list.map((s) => (
        <li key={s.slug}>
          <Link
            href={serviceHref(s.slug)}
            className="group inline-flex min-h-11 items-center gap-2 font-medium text-ink transition-colors duration-150 hover:text-lavender"
          >
            {s.title}
            <Icon
              // The arrow follows the link's hover colour via the `group` class.
              name="arrow-right"
              className="size-4.5 shrink-0 text-muted transition-colors duration-150 group-hover:text-lavender"
            />
          </Link>
        </li>
      ))}
    </ul>
  );
}
