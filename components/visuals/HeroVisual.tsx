import "./hero-visual.css";

/**
 * Homepage hero visual, drawn in code: data points resting on and rising above the glowing horizon
 * arc, joined by hairlines, with two points of light travelling slowly along the arc — information
 * moving and connecting. Decorative only (aria-hidden), no images, no client JavaScript.
 *
 * The SVG fills the `.stage-arc` ellipse box. Its viewBox (300 × 100) has the same 3:1 ratio as that
 * box, so the arc is exactly the inscribed ellipse: centre (150, 50), radii 150 and 50. Only the
 * middle of the ellipse is on screen, so every point sits between about x = 60 and x = 240.
 */

// Points on the arc (angles 60°–124°) and points lifted just above it.
const onArc = [
  [225, 6.7],
  [206.19, 3.64],
  [186.29, 1.49],
  [165.68, 0.27],
  [144.77, 0.03],
  [123.95, 0.76],
  [103.65, 2.45],
  [84.24, 5.06],
  [66.12, 8.55],
] as const;
const lifted = [
  [215.76, 2.06],
  [193.86, -2.02],
  [157.85, -3.33],
  [131.72, -4.23],
  [108.65, -1.06],
  [81.9, 1.45],
] as const;
// [lifted index, arc index] pairs, then lifted-to-lifted pairs.
const toArc = [
  [0, 0],
  [0, 1],
  [1, 1],
  [1, 2],
  [2, 3],
  [2, 4],
  [3, 4],
  [3, 5],
  [4, 5],
  [4, 6],
  [5, 7],
  [5, 8],
] as const;
const between = [
  [1, 2],
  [3, 4],
] as const;

// Left-to-right along the top of the ellipse.
const travel = "M 57.65 10.6 A 150 50 0 0 1 242.35 10.6";

export function HeroVisual() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 300 100"
      className="hero-net absolute inset-0 size-full overflow-visible"
      // Leans 4px from the pointer; the arc layer around it carries the scroll movement.
      data-parallax="screen"
      data-parallax-depth="0"
      data-parallax-mouse="4"
    >
      <defs>
        <radialGradient id="hero-dot">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.35" stopColor="#dccbfa" />
          <stop offset="1" stopColor="#b99aff" stopOpacity="0" />
        </radialGradient>
      </defs>

      <g stroke="#dccbfa" strokeOpacity="0.28" strokeWidth="1" vectorEffect="non-scaling-stroke">
        {toArc.map(([l, a]) => (
          <line
            key={`a${l}-${a}`}
            x1={lifted[l][0]}
            y1={lifted[l][1]}
            x2={onArc[a][0]}
            y2={onArc[a][1]}
            vectorEffect="non-scaling-stroke"
          />
        ))}
        {between.map(([a, b]) => (
          <line
            key={`l${a}-${b}`}
            x1={lifted[a][0]}
            y1={lifted[a][1]}
            x2={lifted[b][0]}
            y2={lifted[b][1]}
            strokeDasharray="2 4"
            vectorEffect="non-scaling-stroke"
          />
        ))}
      </g>

      <g fill="#dccbfa">
        {onArc.map(([x, y], i) => (
          <circle key={`p${i}`} className="hero-node" cx={x} cy={y} r="0.42" />
        ))}
        {lifted.map(([x, y], i) => (
          <circle
            key={`q${i}`}
            className="hero-node"
            cx={x}
            cy={y}
            r="0.6"
            fill="#ffffff"
            style={{ animationDelay: `${i * -1.3}s` }}
          />
        ))}
      </g>

      {/* Travelling light: hidden for reduced motion (globals.css). */}
      <g className="hero-packets">
        <circle r="2.4" fill="url(#hero-dot)">
          <animateMotion dur="11s" repeatCount="indefinite" path={travel} />
        </circle>
        <circle r="1.8" fill="url(#hero-dot)">
          <animateMotion dur="16s" begin="-7s" repeatCount="indefinite" path={travel} />
        </circle>
      </g>
    </svg>
  );
}
