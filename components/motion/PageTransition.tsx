import { ViewTransition, type ReactNode } from "react";

/**
 * Route transition (redesign brief: 250–450 ms) — the one place page-to-page motion lives. Wrap
 * each page's content: when a link or router.push() navigates, the old page fades up and out
 * (160 ms) and the new one rises in (340 ms after a 90 ms wait) — globals.css `.page-exit` /
 * `.page-enter`. Browser back and forward swap instantly, which keeps scroll and form restoration
 * intact. Same-page `#section` links do not navigate, so nothing here runs for them. Not used in
 * layouts: a layout persists across navigations, so enter and exit would never fire there.
 *
 * Vintage TV transition (designed separately): journey links tag their navigation with
 * `routeTransitionTypes(from, to)` (lib/journey.ts) — the hero actions, the header links, the
 * header's "Start a project" and the phone menu. When the TV component is ready it plugs in here
 * and nowhere else: map the `route` type in `enter`/`exit`, and read the titles and destination
 * with `describeRouteTransition(types)` in the `onEnter` / `onExit` callbacks (React passes the
 * types as their second argument), e.g. { from: "Home", to: "About", href: "/about" }. The
 * incoming page itself (`::view-transition-new`) is the destination preview.
 */
export function PageTransition({ children }: { children: ReactNode }) {
  return (
    <ViewTransition enter="page-enter" exit="page-exit" default="none">
      <div>{children}</div>
    </ViewTransition>
  );
}
