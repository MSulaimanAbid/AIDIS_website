/**
 * @file The page-to-page fade transition, built on React's ViewTransition.
 *
 * Why it exists: it is the single place that defines how ordinary page changes animate, and it
 * steps aside when the app-switch transition is used instead.
 */
import { ViewTransition, type ReactNode } from "react";
import { APP_SWITCH } from "@/lib/journey";

/**
 * Route transition (redesign brief: 250–450 ms) — the one place page-to-page motion lives. Wrap
 * each page's content: when a link or router.push() navigates, the old page fades up and out
 * (160 ms) and the new one rises in (340 ms after a 90 ms wait) — globals.css `.page-exit` /
 * `.page-enter`. Browser back and forward swap instantly, which keeps scroll and form restoration
 * intact. Same-page `#section` links do not navigate, so nothing here runs for them. Not used in
 * layouts: a layout persists across navigations, so enter and exit would never fire there.
 *
 * Journey links tag their navigation with `routeTransitionTypes(from, to)` (lib/journey.ts), which
 * `describeRouteTransition(types)` reads back, e.g. { from: "Home", to: "About", href: "/about" }.
 * Moves between the five main pages play the app switch instead (components/motion/AppSwitch.tsx,
 * tagged `app-switch`): it draws its own motion over the page, so this fade stands aside for them.
 *
 * Input: `children`, the page content.
 * Output: the children inside a ViewTransition wrapper.
 *
 * Why: gives navigations a short, consistent animation without each page setting it up.
 */
export function PageTransition({ children }: { children: ReactNode }) {
  return (
    // Per transition type: "none" for app-switch moves, the fade classes for everything else.
    // default="none" means updates that are not enter or exit do not animate.
    <ViewTransition
      enter={{ [APP_SWITCH]: "none", default: "page-enter" }}
      exit={{ [APP_SWITCH]: "none", default: "page-exit" }}
      default="none"
    >
      <div>{children}</div>
    </ViewTransition>
  );
}
