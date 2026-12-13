/**
 * Technical drawing data of every catalog product, in millimetres.
 *
 * These are the workshop's STANDARD sizes, written down so the product pages can show a measured
 * plan. Markus confirms or corrects them; every piece can be made to other sizes on request.
 * The "Specificații" table on the product page reads its dimensions from here too, so the plan and
 * the table always show the same numbers.
 *
 * Axes: x = length (left → right seen from the front), y = depth (front → back), z = height.
 */
import { circle, clamp, move, rrect, smooth } from "./drawing/layout";
import type { DrawingSpec, Extra, Part, V2 } from "./drawing/types";
import type { ImageKey } from "./types";

/* ---------- small helpers ---------- */

const range = (from: number, to: number, step: number) => Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, i) => from + i * step);

/** A standing silhouette (nativity figure) as seen from the front: body, shoulders and a round head. */
function figure(x0: number, w: number, h: number, base = 20): V2[] {
  const headR = w * 0.22, cx = x0 + w / 2, cy = base + h - headR;
  const head: V2[] = Array.from({ length: 13 }, (_, i) => {
    const a = (-40 + (i / 12) * 260) * (Math.PI / 180);
    return [cx + headR * Math.cos(a), cy + headR * Math.sin(a)];
  });
  return [[x0, base], [x0 + w, base], [x0 + w * 0.84, base + h * 0.62], [x0 + w * 0.7, base + h * 0.74], ...head, [x0 + w * 0.3, base + h * 0.74], [x0 + w * 0.16, base + h * 0.62]];
}

/** Five-pointed star centred on (cx, cz), seen from the front. */
function star(cx: number, cz: number, ro: number, ri: number): V2[] {
  return Array.from({ length: 10 }, (_, i) => {
    const a = Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 ? ri : ro;
    return [cx + r * Math.cos(a), cz + r * Math.sin(a)];
  });
}

/** Curved rocker of the rocking horse: radius R, 60 mm tall, seen from the front. */
function rocker(len: number, R: number, h: number): V2[] {
  const mid = len / 2;
  const bottom = range(0, len, 30).map((x): V2 => [x, R - Math.sqrt(R * R - (x - mid) ** 2)]);
  const top = [...bottom].reverse().map(([x, z]): V2 => [x, z + h]);
  return [...bottom, ...top];
}

/** Barrel-shaped climbing wall: narrower at the top and bottom than in the middle. */
function barrel(w: number, h: number, bulge: number): V2[] {
  const zs = range(0, h, 150);
  const side = (z: number) => bulge * (1 - ((z - h / 2) / (h / 2)) ** 2);
  return [...zs.map((z): V2 => [bulge - side(z), z]), ...[...zs].reverse().map((z): V2 => [w - bulge + side(z), z])];
}

/** Cutting board outline seen from above: rounded body with a handle ending in a half circle. */
function boardOutline(): V2[] {
  const body = rrect(0, 0, 330, 250, 25);
  // body corners come as: bottom-right, top-right, top-left, bottom-left (7 points each)
  const br = body.slice(0, 7), tr = body.slice(7, 14), tl = body.slice(14, 21), bl = body.slice(21, 28);
  const end = Array.from({ length: 13 }, (_, i): V2 => {
    const a = -Math.PI / 2 + (i / 12) * Math.PI;
    return [420 + 30 * Math.cos(a), 125 + 30 * Math.sin(a)];
  });
  return [...br, [330, 95], ...end, [330, 155], ...tr, ...tl, ...bl];
}

/* ---------- climbing holds (shapes relative to their centre) ---------- */

const HOLDS: { name: string; at: V2; h: number; shape: V2[] }[] = [
  { name: "os", at: [125, 395], h: 45, shape: smooth([[-95, -32], [-45, -18], [0, -14], [45, -18], [95, -32], [98, 28], [45, 20], [0, 16], [-45, 20], [-98, 28]]) },
  { name: "semilună", at: [355, 410], h: 45, shape: smooth([[-95, 5], [-60, -28], [0, -40], [60, -28], [98, 12], [70, 0], [30, -10], [-20, -10], [-62, 0]]) },
  { name: "rinichi mic", at: [580, 400], h: 35, shape: move(smooth([[-80, -20], [-40, -40], [30, -35], [80, -10], [70, 25], [20, 30], [-10, 15], [-40, 30], [-80, 20]]), 0, 0, 0.6) },
  { name: "triunghi", at: [120, 235], h: 50, shape: smooth([[-78, -45], [0, -50], [82, -42], [45, 10], [0, 62], [-42, 10]]) },
  { name: "ou", at: [345, 240], h: 55, shape: circle(0, 0, 1, 40).map(([x, y]): V2 => [x * 62, y * 50]) },
  { name: "rinichi", at: [140, 80], h: 45, shape: smooth([[-80, -20], [-40, -40], [30, -35], [80, -10], [70, 25], [20, 30], [-10, 15], [-40, 30], [-80, 20]]) },
  { name: "val", at: [420, 85], h: 40, shape: smooth([[-100, -10], [-50, -30], [0, -15], [50, -35], [100, -15], [96, 15], [50, 0], [0, 15], [-50, 0], [-96, 20]]) },
];

/* ---------- the drawings ---------- */

export const DRAWINGS: Partial<Record<ImageKey, DrawingSpec>> = {
  masa: {
    parts: [
      { kind: "box", at: [0, 0, 710], size: [1800, 900, 40], r: 30 },
      ...[60, 1670].flatMap((x) => [60, 770].map((y): Part => ({ kind: "box", at: [x, y, 0], size: [70, 70, 710] }))),
      { kind: "box", at: [130, 70, 610], size: [1540, 22, 100] },
      { kind: "box", at: [130, 808, 610], size: [1540, 22, 100] },
      { kind: "box", at: [70, 130, 610], size: [22, 640, 100] },
      { kind: "box", at: [1708, 130, 610], size: [22, 640, 100] },
    ],
    extras: [
      { view: "top", kind: "poly", pts: [[0, 300], [1800, 300]] },
      { view: "top", kind: "poly", pts: [[0, 600], [1800, 600]] },
    ],
    dims: [
      { view: "front", a: [1800, 710], b: [1800, 750], side: "right", level: 0 },
      { view: "front", a: [1670, 610], b: [1670, 710], side: "right", level: 1 },
      { view: "front", a: [0, 0], b: [60, 0], side: "below", level: 0 },
      { view: "front", a: [60, 0], b: [130, 0], side: "below", level: 1 },
    ],
    notes: [
      { view: "top", at: [9, 9], dir: [-9, -9], radius: 30 },
      { view: "top", at: [900, 450], dir: [14, 9], text: "3 plăci încleiate" },
    ],
  },

  banca: {
    parts: [
      {
        kind: "prism",
        plane: "xz",
        from: 0,
        to: 390,
        path: clamp(smooth([[20, 0], [250, 0], [430, 0], [452, 150], [425, 320], [400, 400], [250, 400], [190, 445], [110, 462], [45, 410], [5, 250], [8, 100]]), 0, 460, 0, 470),
      },
      {
        kind: "prism",
        plane: "xy",
        from: 400,
        to: 455,
        path: clamp(smooth([[250, 12], [520, 2], [820, 20], [1120, 6], [1420, 16], [1600, 4], [1600, 376], [1310, 384], [1010, 364], [710, 378], [410, 366], [250, 372]], 6), 250, 1600, 0, 390),
      },
      { kind: "box", at: [1400, 0, 0], size: [90, 390, 400] },
    ],
    dims: [
      { view: "front", a: [1600, 400], b: [1600, 455], side: "right", level: 0 },
      { view: "front", a: [1490, 0], b: [1490, 400], side: "right", level: 1 },
      { view: "front", a: [1400, 0], b: [1490, 0], side: "below", level: 0 },
    ],
    notes: [
      { view: "front", at: [440, 220], dir: [22, -6], text: "piatră de granit" },
      { view: "top", at: [820, 20], dir: [10, -10], text: "margine naturală" },
    ],
  },

  stand: {
    parts: [
      { kind: "box", at: [0, 0, 200], size: [450, 400, 350] },
      ...[[30, 58], [342, 370]].flatMap(([y0, y1]): Part[] => [
        { kind: "prism", plane: "xz", from: y0, to: y1, path: [[20, 0], [48, 0], [68, 200], [40, 200]] },
        { kind: "prism", plane: "xz", from: y0, to: y1, path: [[430, 0], [402, 0], [382, 200], [410, 200]] },
      ]),
      { kind: "box", at: [195, -12, 472], size: [60, 12, 12] },
    ],
    extras: [
      { view: "front", kind: "rrect", at: [15, 420], size: [420, 118], r: 2, style: "visible" },
      ...range(29, 421, 28).map((x): Extra => ({ view: "front", kind: "poly", pts: [[x, 215], [x, 405]] })),
    ],
    dims: [
      { view: "front", a: [450, 410], b: [450, 550], side: "right", level: 0 },
      { view: "front", a: [450, 0], b: [450, 200], side: "right", level: 1 },
      { view: "front", a: [20, 0], b: [48, 0], side: "below", level: 0 },
    ],
  },

  turn: {
    parts: [
      ...[0, 430].map((x): Part => ({ kind: "prism", plane: "yz", from: x, to: x + 20, path: [[0, 0], [500, 0], [470, 900], [30, 900]] })),
      { kind: "box", at: [20, 40, 280], size: [410, 420, 20] },
      { kind: "box", at: [20, 40, 560], size: [410, 420, 20] },
      { kind: "cyl", axis: "x", at: [20, 70, 860], r: 15, len: 410 },
      { kind: "cyl", axis: "x", at: [20, 430, 860], r: 15, len: 410 },
    ],
    extras: [
      { view: "side", kind: "rrect", at: [120, 640], size: [260, 170], r: 40, style: "visible" },
      { view: "side", kind: "circle", at: [250, 380], r: 70 },
      { view: "side", kind: "circle", at: [250, 380], r: 40 },
    ],
    dims: [
      { view: "front", a: [450, 0], b: [450, 300], side: "right", level: 0 },
      { view: "front", a: [450, 0], b: [450, 580], side: "right", level: 1 },
    ],
    notes: [
      { view: "side", at: [300, 330], dir: [8, -8], text: "gravură" },
      { view: "front", at: [225, 860], dir: [14, 8], diameter: 30 },
    ],
  },

  calut: {
    parts: [
      { kind: "prism", plane: "xz", from: 0, to: 25, path: rocker(900, 1100, 60) },
      { kind: "prism", plane: "xz", from: 275, to: 300, path: rocker(900, 1100, 60) },
      { kind: "box", at: [250, 25, 70], size: [30, 250, 260] },
      { kind: "box", at: [620, 25, 70], size: [30, 250, 260] },
      { kind: "box", at: [300, 25, 330], size: [300, 250, 20] },
      {
        kind: "prism",
        plane: "xz",
        from: 135,
        to: 165,
        path: smooth([[180, 330], [330, 330], [310, 440], [270, 520], [220, 580], [150, 612], [70, 600], [30, 555], [80, 530], [140, 520], [175, 470], [170, 400]]),
      },
      { kind: "prism", plane: "xz", from: 135, to: 165, path: smooth([[640, 330], [760, 330], [790, 410], [740, 462], [690, 420], [650, 380]]) },
      { kind: "cyl", axis: "y", at: [215, 20, 525], r: 12, len: 260 },
    ],
    dims: [{ view: "front", a: [900, 0], b: [600, 350], side: "right", level: 0 }],
    notes: [
      { view: "front", at: [450, 0], dir: [4, 14], radius: 1100 },
      { view: "front", at: [215, 525], dir: [-14, 10], diameter: 24 },
    ],
  },

  perete: {
    parts: [
      { kind: "prism", plane: "xz", from: 0, to: 18, path: barrel(1200, 2400, 100) },
      ...[200, 1170, 2140].map((z): Part => ({ kind: "box", at: [250, 18, z], size: [700, 22, 60] })),
      ...[450, 900, 1350, 1800, 2150].flatMap((z, row) =>
        (row % 2 ? [450, 750] : [300, 600, 900]).map((x): Part => ({ kind: "cyl", axis: "y", at: [x, -40, z], r: 45, len: 40 })),
      ),
    ],
    hidden: { front: false },
    dims: [
      { view: "front", a: [100, 2400], b: [1100, 2400], side: "above", level: 0 },
      { view: "side", a: [0, 0], b: [18, 0], side: "below", level: 0 },
      { view: "front", a: [1200, 450], b: [1200, 900], side: "right", level: 0 },
    ],
    notes: [{ view: "front", at: [345, 450], dir: [-22, -14], diameter: 90 }],
  },

  hangboard: {
    parts: [
      { kind: "box", at: [0, 0, 0], size: [600, 50, 150], r: 6 },
      { kind: "cyl", axis: "z", at: [110, 25, 150], r: 16, len: 70 },
      { kind: "cyl", axis: "z", at: [490, 25, 150], r: 16, len: 70 },
    ],
    extras: [
      ...[[30, 130], [180, 100], [320, 100], [440, 130]].map(([x, w]): Extra => ({ view: "front", kind: "rrect", at: [x, 112], size: [w, 22], r: 10, style: "visible" })),
      ...[[40, 60], [120, 60], [200, 80], [320, 80], [420, 60], [500, 60]].map(([x, w]): Extra => ({ view: "front", kind: "rrect", at: [x, 68], size: [w, 24], r: 11, style: "visible" })),
      { view: "front", kind: "rrect", at: [60, 22], size: [480, 20], r: 9, style: "visible" },
    ],
    dims: [
      { view: "front", a: [600, 112], b: [600, 134], side: "right", level: 0 },
      { view: "front", a: [600, 0], b: [600, 150], side: "right", level: 1 },
    ],
    notes: [
      { view: "front", at: [110, 200], dir: [-12, 6], diameter: 32 },
      { view: "top", at: [300, 30], dir: [12, -9], text: "muchii adânci 20 / 15 / 10" },
    ],
  },

  prize: {
    parts: HOLDS.map((h): Part => ({ kind: "prism", plane: "xy", from: 0, to: h.h, path: move(h.shape, h.at[0], h.at[1]) })),
    extras: HOLDS.map((h): Extra => ({ view: "top", kind: "circle", at: h.at, r: 5, style: "visible" })),
    hidden: { front: false, side: false },
    dims: [{ view: "front", a: [700, 0], b: [700, 55], side: "right", level: 0 }],
    notes: [
      { view: "top", at: [350, 240], dir: [16, 6], diameter: 10 },
      { view: "top", at: [440, 88], dir: [14, -6], text: "7 prize, 100–200 mm" },
    ],
  },

  inele: {
    parts: [
      { kind: "cyl", axis: "z", at: [300, 120, 0], r: 13, len: 140 },
      ...[0, 20, 40, 60, 80].map((z): Part => ({ kind: "cyl", axis: "z", at: [300, 120, z], r: 35, len: 20, ri: 16 })),
      ...([[60, 75], [155, 45], [100, 180], [205, 200]] as V2[]).map(([x, y]): Part => ({ kind: "cyl", axis: "z", at: [x, y, 0], r: 35, len: 20, ri: 16 })),
    ],
    hidden: { front: false, side: false },
    dims: [{ view: "front", a: [335, 0], b: [335, 20], side: "right", level: 0 }],
    notes: [
      { view: "top", at: [229, 216], dir: [10, 10], diameter: 70 },
      { view: "top", at: [164, 59], dir: [14, -8], diameter: 32 },
      { view: "front", at: [313, 130], dir: [12, 8], diameter: 26 },
    ],
  },

  iesle: {
    parts: [
      { kind: "box", at: [0, 0, 0], size: [600, 150, 20] },
      { kind: "prism", plane: "xz", from: 110, to: 128, path: [[150, 20], [450, 20], [450, 240], [300, 330], [150, 240]] },
      { kind: "prism", plane: "xz", from: 110, to: 128, path: star(300, 348, 22, 9) },
      { kind: "prism", plane: "xz", from: 30, to: 48, path: figure(20, 45, 190) },
      { kind: "prism", plane: "xz", from: 60, to: 78, path: figure(75, 45, 180) },
      { kind: "prism", plane: "xz", from: 40, to: 58, path: figure(205, 45, 140) },
      { kind: "prism", plane: "xz", from: 40, to: 58, path: figure(345, 50, 200) },
      { kind: "prism", plane: "xz", from: 60, to: 78, path: figure(470, 45, 175) },
      { kind: "prism", plane: "xz", from: 30, to: 48, path: figure(530, 45, 185) },
      { kind: "box", at: [272, 60, 20], size: [56, 30, 22] },
    ],
    hidden: { front: false },
    dims: [
      { view: "front", a: [600, 0], b: [600, 20], side: "right", level: 0 },
      { view: "front", a: [600, 20], b: [395, 220], side: "right", level: 1 },
    ],
    notes: [{ view: "front", at: [300, 348], dir: [16, 6], text: "stea" }],
  },

  dotart: {
    parts: [{ kind: "box", at: [0, 0, 0], size: [600, 18, 400] }],
    extras: range(60, 540, 12).flatMap((x) =>
      range(50, 350, 12).map((z): Extra => {
        const r = 0.6 + 2.2 * (0.5 + 0.5 * Math.sin(x / 55) * Math.cos(z / 45));
        return { view: "front", kind: "circle", at: [x, z], r };
      }),
    ),
    dims: [{ view: "front", a: [0, 50], b: [12, 50], side: "below", level: 0 }],
    notes: [{ view: "front", at: [100, 350], dir: [0, 6], text: "puncte Ø1–5, pas 12 (simplificat)" }],
  },

  board: {
    parts: [{ kind: "prism", plane: "xy", from: 0, to: 20, path: boardOutline() }],
    extras: [{ view: "top", kind: "circle", at: [425, 125], r: 10, style: "visible" }],
    dims: [
      { view: "top", a: [0, 0], b: [330, 0], side: "below", level: 0 },
      { view: "top", a: [450, 95], b: [450, 155], side: "right", level: 0 },
      { view: "front", a: [450, 0], b: [450, 20], side: "right", level: 0 },
    ],
    notes: [
      { view: "top", at: [425, 135], dir: [8, 12], diameter: 20 },
      { view: "top", at: [7, 243], dir: [-8, 8], radius: 25 },
    ],
  },

  platter: {
    parts: [{ kind: "cyl", axis: "z", at: [175, 175, 0], r: 175, len: 30 }],
    extras: [40, 80, 120, 150, 165].map((r): Extra => ({ view: "top", kind: "circle", at: [175, 175], r })),
    dims: [{ view: "front", a: [350, 0], b: [350, 30], side: "right", level: 0 }],
    notes: [
      { view: "top", at: [299, 299], dir: [10, 10], diameter: 350 },
    ],
  },

  plaque: {
    parts: [
      { kind: "prism", plane: "xz", from: 0, to: 20, path: rrect(0, 0, 400, 200, 20) },
      { kind: "line", pts: [[30, 10, 170], [200, 10, 330], [370, 10, 170]] },
      { kind: "cyl", axis: "y", at: [200, -5, 335], r: 6, len: 35 },
    ],
    extras: [
      { view: "front", kind: "circle", at: [30, 170], r: 3, style: "visible" },
      { view: "front", kind: "circle", at: [370, 170], r: 3, style: "visible" },
    ],
    dims: [
      { view: "front", a: [400, 170], b: [400, 200], side: "right", level: 0 },
      { view: "front", a: [400, 0], b: [400, 200], side: "right", level: 1 },
      { view: "front", a: [0, 0], b: [30, 0], side: "below", level: 0 },
    ],
    notes: [
      { view: "front", at: [370, 170], dir: [12, -12], diameter: 6 },
      { view: "front", at: [115, 250], dir: [-14, 10], text: "sfoară de iută ≈ 450" },
    ],
  },

  box: {
    parts: [
      { kind: "box", at: [0, 0, 0], size: [300, 220, 55], r: 6 },
      { kind: "box", at: [0, 0, 55], size: [300, 220, 25], r: 6 },
      { kind: "box", at: [140, -4, 47], size: [20, 4, 16] },
    ],
    extras: [{ view: "top", kind: "rrect", at: [20, 20], size: [260, 180], r: 4 }],
    dims: [
      { view: "front", a: [300, 0], b: [300, 55], side: "right", level: 0 },
      { view: "front", a: [300, 55], b: [300, 80], side: "right", level: 1 },
    ],
    notes: [
      { view: "top", at: [150, 200], dir: [10, -14], text: "chenar gravat" },
      { view: "top", at: [110, 110], dir: [-16, -10], text: "text gravat, ales de tine" },
      { view: "front", at: [150, 55], dir: [16, -12], text: "încuietoare alamă" },
    ],
  },

  clock: {
    parts: [
      { kind: "cyl", axis: "y", at: [150, 0, 150], r: 150, len: 25 },
      { kind: "box", at: [122, 25, 122], size: [56, 16, 56] },
    ],
    extras: [
      { view: "front", kind: "poly", pts: [[150, 150], [150, 225]], style: "visible" },
      { view: "front", kind: "poly", pts: [[150, 150], [245, 150]], style: "visible" },
      ...range(0, 330, 30).map((deg): Extra => {
        const a = (deg * Math.PI) / 180;
        return { view: "front", kind: "poly", pts: [[150 + 120 * Math.cos(a), 150 + 120 * Math.sin(a)], [150 + 136 * Math.cos(a), 150 + 136 * Math.sin(a)]], style: "visible" };
      }),
    ],
    dims: [{ view: "side", a: [0, 0], b: [25, 0], side: "below", level: 0 }],
    notes: [
      { view: "front", at: [256, 256], dir: [10, 10], diameter: 300 },
      { view: "side", at: [33, 150], dir: [12, 12], text: "mecanism 56 × 56" },
    ],
  },

  coasters: {
    parts: ([[60, 60], [175, 60], [60, 175], [175, 175]] as V2[]).map(([x, y]): Part => ({ kind: "cyl", axis: "z", at: [x, y, 0], r: 50, len: 10 })),
    extras: ([[60, 60], [175, 60], [60, 175], [175, 175]] as V2[]).flatMap(([x, y]) => [15, 30, 42].map((r): Extra => ({ view: "top", kind: "circle", at: [x, y], r }))),
    hidden: { front: false, side: false },
    dims: [{ view: "front", a: [225, 0], b: [225, 10], side: "right", level: 0 }],
    notes: [{ view: "top", at: [210, 210], dir: [12, 10], diameter: 100 }],
  },
};

export const drawingFor = (img: string): DrawingSpec | undefined => DRAWINGS[img as ImageKey];
