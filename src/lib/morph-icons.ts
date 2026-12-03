import type { IconNode } from "morphicons"

// MorphIcon consumes Lucide's SVG nodes rather than lucide-react components.
// Keep these shapes aligned with the icons already used by the window controls.
export const panelLeftCloseIcon: IconNode = [
  ["rect", { width: 18, height: 18, x: 3, y: 3, rx: 2 }],
  ["path", { d: "M9 3v18" }],
  ["path", { d: "m16 15-3-3 3-3" }],
]

export const panelLeftOpenIcon: IconNode = [
  ["rect", { width: 18, height: 18, x: 3, y: 3, rx: 2 }],
  ["path", { d: "M9 3v18" }],
  ["path", { d: "m14 9 3 3-3 3" }],
]

export const squareIcon: IconNode = [
  ["rect", { width: 18, height: 18, x: 3, y: 3, rx: 2 }],
]

export const squaresSubtractIcon: IconNode = [
  ["path", { d: "M10 22a2 2 0 0 1-2-2" }],
  ["path", { d: "M16 22h-2" }],
  ["path", { d: "M16 4a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h3a1 1 0 0 0 1-1v-5a2 2 0 0 1 2-2h5a1 1 0 0 0 1-1z" }],
  ["path", { d: "M20 8a2 2 0 0 1 2 2" }],
  ["path", { d: "M22 14v2" }],
  ["path", { d: "M22 20a2 2 0 0 1-2 2" }],
]
