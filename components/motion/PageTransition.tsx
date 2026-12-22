import { ViewTransition, type ReactNode } from "react";

/**
 * Route transition (redesign brief: 250–450 ms). Wrap each page's content: when a link or
 * router.push() navigates, the old page fades up and out (160 ms) and the new one rises in
 * (340 ms after a 90 ms wait) — globals.css `.page-exit` / `.page-enter`. Browser back and
 * forward swap instantly, which keeps scroll and form restoration intact. Not used in layouts:
 * a layout persists across navigations, so enter and exit would never fire there.
 */
export function PageTransition({ children }: { children: ReactNode }) {
  return (
    <ViewTransition enter="page-enter" exit="page-exit" default="none">
      <div>{children}</div>
    </ViewTransition>
  );
}
