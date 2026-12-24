// SPDX-License-Identifier: AGPL-3.0-or-later
//
// The amethyst from the app's icon as a line drawing: crystals standing in their rock, in the 2:1
// view and single stroke of the Hairline figures beside them (https://hairline.lucasmarkes.com).
// Only geometry is here, so the build can draw it at rest and the browser can redraw it as the
// crystals grow, which they do in the app's splash screen too. See components/Crystals.astro.

// The drawing at its tallest, cut close: the rock stands on the bottom edge.
export const VIEW = { width: 250, height: 304 };

type Vec2 = [number, number];
type Vec3 = [number, number, number];

/** A solid as two paths: its filled outline, and the edges between the faces that can be seen. */
export interface Solid {
  outline: string;
  edges: string;
}

interface Crystal {
  /** Where it leaves the rock. */
  at: Vec2;
  /** How far it leans along x and y, for each unit it rises. */
  lean: Vec2;
  radius: number;
  length: number;
  /** How much of the length is the point. */
  tip: number;
  /** The turn of its six sides, in degrees. */
  turn: number;
}

// +x runs down to the right and +y down to the left, so a larger x + y is nearer the reader.
// They are drawn in this order: from the back to the front.
export const CRYSTALS: Crystal[] = [
  { at: [38, -46], lean: [0.3, -0.34], radius: 6, length: 40, tip: 10, turn: 8 },
  { at: [-16, -16], lean: [-0.02, 0.02], radius: 19, length: 128, tip: 30, turn: 12 },
  { at: [-42, 14], lean: [-0.2, 0.22], radius: 14, length: 86, tip: 21, turn: 26 },
  { at: [20, -26], lean: [0.16, -0.17], radius: 15.5, length: 106, tip: 25, turn: 4 },
  { at: [-32, 44], lean: [-0.3, 0.34], radius: 6, length: 34, tip: 9, turn: 40 },
  { at: [2, 24], lean: [-0.07, 0.12], radius: 11.5, length: 60, tip: 17, turn: 18 },
  { at: [30, 4], lean: [0.14, -0.08], radius: 13, length: 68, tip: 19, turn: 33 },
];

/** The one that is lit until the pointer picks another. */
export const TALLEST = 1;

/** How long a crystal may get, against its length at rest. */
export const GROWN = 1.28;

const SCALE = 1.5;
const ORIGIN: Vec2 = [122, 246];
const ROCK_TOP = 10;

function project([x, y, z]: Vec3): Vec2 {
  const s = Math.SQRT1_2 * SCALE;
  return [ORIGIN[0] + (x - y) * s, ORIGIN[1] + (x + y) * s * 0.5 - z * SCALE * 0.866];
}

const n = (v: number) => Math.round(v * 100) / 100;
const point = ([x, y]: Vec2) => `${n(x)} ${n(y)}`;
const closed = (ps: Vec2[]) => `M${ps.map(point).join('L')}Z`;
const line = (a: Vec2, b: Vec2) => `M${point(a)}L${point(b)}`;
const cross = (o: Vec2, a: Vec2, b: Vec2) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);

export function hull(points: Vec2[]): Vec2[] {
  const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (ps: Vec2[]) => {
    const out: Vec2[] = [];
    for (const p of ps) {
      while (out.length > 1 && cross(out[out.length - 2], out[out.length - 1], p) <= 0) out.pop();
      out.push(p);
    }
    return out.slice(0, -1);
  };
  return [...half(sorted), ...half(sorted.reverse())];
}

/** A convex solid: its outline, and every edge between two faces that both face the reader. */
function solid(corners: Vec3[], faces: number[][]): Solid {
  const ps = corners.map(project);
  const seen = new Map<string, number>();
  let edges = '';
  for (const face of faces) {
    // Faces are listed so that the ones facing the reader run clockwise on the screen.
    const area = face.reduce((sum, a, i) => {
      const b = face[(i + 1) % face.length];
      return sum + ps[a][0] * ps[b][1] - ps[b][0] * ps[a][1];
    }, 0);
    if (area <= 0) continue;
    face.forEach((a, i) => {
      const b = face[(i + 1) % face.length];
      const key = a < b ? `${a}-${b}` : `${b}-${a}`;
      if (seen.has(key)) edges += line(ps[a], ps[b]);
      seen.set(key, 1);
    });
  }
  return { outline: closed(hull(ps)), edges };
}

const ring = (count: number, at: (angle: number, i: number) => Vec3) =>
  Array.from({ length: count }, (_, i) => at((i / count) * Math.PI * 2, i));

/** Crystal `i` at `growth` times its length at rest. */
export function crystal(i: number, growth = 1): Solid {
  const { at, lean, radius, length, tip, turn } = CRYSTALS[i];
  const size = Math.hypot(lean[0], lean[1], 1);
  const axis: Vec3 = [lean[0] / size, lean[1] / size, 1 / size];
  const along = (d: number): Vec3 => [at[0] + axis[0] * d, at[1] + axis[1] * d, ROCK_TOP + axis[2] * d];
  const around = (centre: Vec3) =>
    ring(6, (a) => {
      const t = a + (turn * Math.PI) / 180;
      const x = Math.cos(t) * radius;
      const y = Math.sin(t) * radius;
      // Kept square to the axis, near enough for these small leans.
      return [centre[0] + x, centre[1] + y, centre[2] - x * lean[0] - y * lean[1]];
    });
  const top = length * growth;
  const corners = [...around(along(-6)), ...around(along(top - tip)), along(top)];
  const faces = Array.from({ length: 6 }, (_, k) => {
    const next = (k + 1) % 6;
    return [
      [k, k + 6, next + 6, next],
      [k + 6, 12, next + 6],
    ];
  }).flat();
  return solid(corners, faces);
}

/** A rough stone: an uneven ring on the ground, and a smaller one above it. */
function stone(x: number, y: number, rx: number, ry: number, height: number, seed: number): Solid {
  const count = 8;
  const rough = (i: number, k: number) => 0.86 + 0.24 * Math.abs(Math.sin((i + 1) * 12.9898 * (k + seed)));
  const foot = ring(count, (a, i) => [x + Math.cos(a) * rx * rough(i, 1), y + Math.sin(a) * ry * rough(i, 1), 0]);
  const head = ring(count, (a, i) => [
    x + Math.cos(a + 0.2) * rx * 0.68 * rough(i, 2),
    y + Math.sin(a + 0.2) * ry * 0.68 * rough(i, 2),
    height,
  ]);
  const sides = Array.from({ length: count }, (_, k) => {
    const next = (k + 1) % count;
    return [k, k + count, next + count, next];
  });
  return solid([...foot, ...head], [...sides, Array.from({ length: count }, (_, k) => 2 * count - 1 - k)]);
}

/** The rock, from the back to the front: under the crystals, after the first BACK of them, and after them all. */
export const BACK = 4;
export const BED: Solid[] = [stone(0, 0, 72, 72, 12, 0.37)];
export const MIDDLE: Solid[] = [stone(18, -8, 24, 22, 24, 0.61), stone(-22, 18, 25, 23, 22, 0.47), stone(0, 6, 22, 22, 24, 0.19)];
export const FRONT: Solid[] = [
  stone(-22, 56, 21, 17, 15, 0.71),
  stone(54, -20, 18, 21, 16, 0.53),
  stone(14, 50, 22, 17, 17, 0.29),
  stone(48, 22, 20, 24, 18, 0.83),
];

/** Where crystal `i` stands across the drawing: the middle of it at rest, which never moves. */
export function middle(i: number): number {
  const { at, lean, length } = CRYSTALS[i];
  return project([at[0] + lean[0] * length * 0.5, at[1] + lean[1] * length * 0.5, 0])[0];
}
