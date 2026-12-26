/**
 * @file The public page frame: skip link, header, main landmark and footer.
 *
 * Why it exists: the (site) layout and the 404 page need the exact same frame, so it lives here.
 */
import type { ReactNode } from "react";
import { Footer } from "./Footer";
import { Header } from "./Header";
import { SkipLink } from "./SkipLink";

/**
 * Public header, main landmark and footer — shared by the (site) layout and the 404 page.
 *
 * Input: `children`, the page content.
 * Output: the skip link, header, <main id="main"> holding the children, and the footer.
 *
 * Why: keeps every public page's structure and landmarks identical.
 */
export function SiteChrome({ children }: { children: ReactNode }) {
  return (
    <>
      <SkipLink />
      <Header />
      <main
        // id="main" is the skip link's target; tabIndex -1 lets it receive focus without a tab stop.
        id="main"
        tabIndex={-1}
        className="flex-1 focus:outline-none"
      >
        {children}
      </main>
      <Footer />
    </>
  );
}
