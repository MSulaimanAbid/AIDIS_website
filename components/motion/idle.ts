/**
 * @file Helper that delays non-essential setup work until the browser is idle.
 *
 * Why it exists: decorative effects can start a moment later without anyone noticing, and moving
 * them out of the hydration task makes the page interactive sooner.
 */

/**
 * Runs `start` once the browser is idle after hydration (or after a short delay where
 * requestIdleCallback is missing, e.g. Safari), and returns a function that cancels it or runs the
 * cleanup `start` returned. Used by decorative effects that need nothing at first paint: their
 * setup (matchMedia reads, observers, stylesheets) would otherwise force style and layout inside
 * the hydration task and delay the page becoming interactive (desktop premium brief, Stage 6).
 *
 * Input: `start`, the setup function; it may return its own cleanup function.
 * Output: a cancel function, suitable as a useEffect cleanup.
 *
 * Why: one helper so every effect delays itself the same way and cleans up safely whether or not
 * `start` has run yet.
 */
export function whenIdle(start: () => (() => void) | void): () => void {
  let cleanup: (() => void) | void;
  // Set when cancelled, so a late idle callback does not start the effect after unmount.
  let done = false;
  /** Runs the setup unless cancelled. Input: none. Output: nothing. */
  const run = () => {
    if (!done) cleanup = start();
  };
  // Typed as always present, but Safari does not ship it.
  if (typeof window.requestIdleCallback === "function") {
    // The timeout makes sure it still runs within 800ms on a busy page.
    const id = window.requestIdleCallback(run, { timeout: 800 });
    return () => {
      done = true;
      window.cancelIdleCallback(id);
      cleanup?.();
    };
  }
  // Fallback: a short fixed delay.
  const timer = window.setTimeout(run, 150);
  return () => {
    done = true;
    window.clearTimeout(timer);
    cleanup?.();
  };
}
