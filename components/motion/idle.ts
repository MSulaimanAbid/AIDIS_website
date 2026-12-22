/**
 * Runs `start` once the browser is idle after hydration (or after a short delay where
 * requestIdleCallback is missing, e.g. Safari), and returns a function that cancels it or runs the
 * cleanup `start` returned. Used by decorative effects that need nothing at first paint: their
 * setup (matchMedia reads, observers, stylesheets) would otherwise force style and layout inside
 * the hydration task and delay the page becoming interactive (desktop premium brief, Stage 6).
 */
export function whenIdle(start: () => (() => void) | void): () => void {
  let cleanup: (() => void) | void;
  let done = false;
  const run = () => {
    if (!done) cleanup = start();
  };
  // Typed as always present, but Safari does not ship it.
  if (typeof window.requestIdleCallback === "function") {
    const id = window.requestIdleCallback(run, { timeout: 800 });
    return () => {
      done = true;
      window.cancelIdleCallback(id);
      cleanup?.();
    };
  }
  const timer = window.setTimeout(run, 150);
  return () => {
    done = true;
    window.clearTimeout(timer);
    cleanup?.();
  };
}
