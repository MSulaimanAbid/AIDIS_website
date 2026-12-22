import Link from "next/link";
import { cn } from "@/lib/cn";
import { Icon } from "@/components/ui/Icon";
import { serviceHref, services, type ServiceSlug } from "@/content/services";
import { serviceIcons } from "./service-icons";

/** Compact service links with icon and summary. Leaves out `exclude` (the current service). */
export function RelatedServices({
  exclude,
  only,
  headingLevel: H = "h3",
  className,
}: {
  exclude?: ServiceSlug;
  /** Show just these services, in this order. */
  only?: readonly ServiceSlug[];
  headingLevel?: "h3" | "h4";
  className?: string;
}) {
  const list = only
    ? only.flatMap((slug) => services.filter((s) => s.slug === slug))
    : services.filter((s) => s.slug !== exclude);
  return (
    <ul
      data-reveal="stagger"
      className={cn(
        "grid gap-4",
        list.length === 5 && "sm:grid-cols-2 lg:grid-cols-5",
        list.length > 1 && list.length !== 5 && "sm:grid-cols-2 lg:grid-cols-4",
        className,
      )}
    >
      {list.map((s, i) => (
        <li
          key={s.slug}
          className={cn(list.length === 5 && i === 4 && "sm:col-span-2 lg:col-span-1")}
        >
          <Link
            href={serviceHref(s.slug)}
            className="group card-interactive card-glow relative flex h-full min-h-11 flex-col gap-3 rounded-card border border-line bg-surface p-5"
          >
            <span className="flex items-center justify-between gap-3">
              <span className="grid size-10 place-items-center rounded-lg bg-lavender-100 text-lavender transition-colors duration-160 group-hover:bg-primary group-hover:text-white">
                <Icon name={serviceIcons[s.slug]} className="size-5" />
              </span>
              <Icon name="arrow-right" className="arrow-nudge size-5 text-lavender" />
            </span>
            <H className="text-label font-semibold text-white">{s.title}</H>
            <span className="text-sm leading-5 text-muted">{s.summary}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
