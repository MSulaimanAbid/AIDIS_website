import type { ReactNode } from "react";
import { Footer } from "./Footer";
import { Header } from "./Header";
import { SkipLink } from "./SkipLink";

/** Public header, main landmark and footer — shared by the (site) layout and the 404 page. */
export function SiteChrome({ children }: { children: ReactNode }) {
  return (
    <>
      {/* One shared background for every public page (globals.css .page-backdrop). */}
      <div
        aria-hidden="true"
        className="page-backdrop"
        data-parallax="screen"
        data-parallax-depth="22"
      />
      <SkipLink />
      <Header />
      <main id="main" tabIndex={-1} className="flex-1 focus:outline-none">
        {children}
      </main>
      <Footer />
    </>
  );
}
