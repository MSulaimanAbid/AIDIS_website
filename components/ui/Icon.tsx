/**
 * @file The site's single set of line icons.
 *
 * What it does: stores each icon as one SVG path and renders it by name.
 *
 * Why it exists: one consistent icon style (2px square-capped strokes) with
 * no icon library to download; `IconName` makes unknown names a type error.
 */
import type { SVGProps } from "react";

// Each icon's SVG path on a 24x24 grid, keyed by name.
const paths = {
  "arrow-right": "M5 12h14M13 6l6 6-6 6",
  menu: "M4 7h16M4 12h16M4 17h16",
  close: "M6 6l12 12M18 6L6 18",
  check: "M5 12.5l4.5 4.5L19 7.5",
  info: "M12 16v-5M12 8h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z",
  warning:
    "M12 9v4M12 17h.01M10.3 3.9L2.4 18a2 2 0 001.7 3h15.8a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0z",
  error: "M12 8v5M12 16h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z",
  mail: "M4 6h16v12H4zM4 7l8 6 8-6",
  "map-pin":
    "M12 21s-7-6.1-7-11.5a7 7 0 0114 0C19 14.9 12 21 12 21zM12 12a2.5 2.5 0 100-5 2.5 2.5 0 000 5z",
  // Service and feature icons. `assistant` (a reply in a speech bubble) stands for AI Development.
  assistant: "M4 5h16v11H10l-4 4v-4H4zM8 9h8M8 12h5",
  sparkles:
    "M12 3l1.8 4.7 4.7 1.8-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8zM19 15l.8 2.2 2.2.8-2.2.8L19 21l-.8-2.2-2.2-.8 2.2-.8z",
  code: "M8 8l-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14",
  devices: "M3 5h13v10H3zM7 19h5M9.5 15v4M18 9h3v10h-3z",
  chart: "M3 20h18M6 16v-5M11 16V6M16 16v-8",
  workflow: "M4 7h11M11 3l4 4-4 4M20 17H9M13 13l-4 4 4 4",
  layers: "M12 3l9 5-9 5-9-5zM3 13l9 5 9-5",
  file: "M6 3h8l4 4v14H6zM14 3v4h4M9 13h6M9 17h6",
  clock: "M12 7v5l3 2M21 12a9 9 0 11-18 0 9 9 0 0118 0z",
  shield: "M12 3l8 3v6c0 4.5-3.4 8.2-8 9-4.6-.8-8-4.5-8-9V6z",
  users:
    "M9 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM2.5 20c.6-3.4 3.2-5.5 6.5-5.5s5.9 2.1 6.5 5.5M16 4.5a3.5 3.5 0 010 6.5M18 14.8c1.9.7 3.1 2.6 3.5 5.2",
  target: "M21 12a9 9 0 11-18 0 9 9 0 0118 0zM17 12a5 5 0 11-10 0 5 5 0 0110 0zM12 12h.01",
  search: "M11 18a7 7 0 100-14 7 7 0 000 14zM20 20l-4-4",
  message: "M4 5h16v11H9l-5 4z",
  database:
    "M4 6c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3zM4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3",
} as const;

/** Any icon name defined above. */
export type IconName = keyof typeof paths;

/**
 * Decorative stroke icon: one set, a 2px square-capped stroke (pixel feel), 18px by default, in the
 * colour of its text role.
 * Always paired with visible text, so hidden from assistive tech.
 *
 * Input: `name` (which icon), optional `className` and other SVG props.
 * Output: an aria-hidden `<svg>` drawing the icon in `currentColor`.
 *
 * Why: icons support the text; they never carry meaning on their own.
 */
export function Icon({
  name,
  className = "",
  ...rest
}: { name: IconName } & Omit<SVGProps<SVGSVGElement>, "children">) {
  // 18px unless the caller sets a size: an SVG with no size fills its container in WebKit.
  const sized = /(^|[\s:])(size|w|h)-/.test(className);
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="square"
      strokeLinejoin="miter"
      aria-hidden="true"
      // Stops old IE/Edge from putting the SVG in the Tab order.
      focusable="false"
      className={sized ? className : `size-4.5 ${className}`.trim()}
      {...rest}
    >
      <path d={paths[name]} />
    </svg>
  );
}
