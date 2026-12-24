/**
 * First tab stop on every page: hidden above the screen until focused, then it slides into the
 * top-left corner as a light chip with the site's focus ring.
 */
export function SkipLink() {
  return (
    <a
      href="#main"
      className="fixed top-4 left-4 z-50 inline-flex min-h-11 -translate-y-24 items-center rounded-control bg-ink px-4 font-medium text-night transition-transform duration-150 focus:translate-y-0"
    >
      Skip to main content
    </a>
  );
}
