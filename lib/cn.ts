/**
 * @file Tiny helper for building `className` strings.
 *
 * Why it exists: components often add classes conditionally; this keeps that
 * readable without pulling in a library.
 */

/**
 * Joins class names, skipping falsy values.
 *
 * Input: any number of class strings, or false/null/undefined for "no class".
 * Output: the truthy strings joined with single spaces, e.g. `cn("a", false, "b")` → "a b".
 *
 * Why: allows `cn("btn", active && "btn-active")` style conditional classes.
 */
export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}
