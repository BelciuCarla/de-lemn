/**
 * Turns a DrawingSpec into a finished A3 sheet: four orthographic views (first-angle projection,
 * ISO/European), dimensions, centre lines, a small isometric view and the title block.
 * Pure functions, no DOM: the result is plain data that the React component draws as SVG,
 * and that the tests check (everything on the sheet, no text on top of other text).
 *
 * Units: the spec is in millimetres of the real piece; the sheet is in millimetres of paper.
 */
import type { Dim, DrawingSpec, Extra, LineStyle, Note, Part, V2, V3, ViewName } from "./types";

export const SHEET = { w: 420, h: 297, border: 10 };
export const TITLE = { w: 128, h: 40 };
const FONT = 3.2; // dimension text height on paper
const LABEL_FONT = 3.4;
const CHAR_W = 0.6; // average character width / font size (Arial)
const STEP = 7; // distance between dimension rows
const FIRST = 7; // distance from the piece to the first dimension row
const ARROW = 2.4;

export const VIEW_LABEL: Record<ViewName, string> = {
  front: "VEDERE DIN FAȚĂ",
  top: "VEDERE DE SUS",
  side: "VEDERE LATERALĂ STÂNGA",
  bottom: "VEDERE DE JOS",
};

/** Real scale factors tried, from the largest drawing to the smallest (s = real mm per paper mm). */
const SCALES = [0.5, 1, 2, 5, 10, 20, 25, 50];
export const scaleLabel = (s: number) => (s < 1 ? `${Math.round(1 / s)}:1` : `1:${s}`);

export type Rect = { x: number; y: number; w: number; h: number };
export type TextItem = { x: number; y: number; text: string; size: number; rotate?: number; anchor?: "start" | "middle" | "end"; mm?: number; prefix?: string; group: "dims" | "labels" | "title" };
export type DimOut = { lines: string; arrows: string; text: TextItem };
export type ViewOut = {
  name: ViewName;
  /** Area of the piece itself on paper. */
  rect: Rect;
  /** rect plus the room taken by its dimensions and label. */
  frame: Rect;
  /** Outlines of the parts, farthest first (drawn filled, then the same list dashed for hidden edges). */
  solids: string[];
  showHidden: boolean;
  lines: string[];
  thin: string[];
  centers: string[];
  dims: DimOut[];
  notes: { line: string; text: TextItem }[];
  label: TextItem;
};
export type SheetLayout = {
  scale: number;
  scaleText: string;
  views: ViewOut[];
  iso?: { rect: Rect; faces: { d: string; edges?: string }[] };
  title: { rect: Rect; lines: string; texts: TextItem[]; symbol: string };
  /** Overall size of the piece in mm: length × depth × height. */
  size: { l: number; d: number; h: number };
};

/* ---------------- geometry helpers ---------------- */

const r2 = (n: number) => Math.round(n * 100) / 100;

export function rrect(x: number, y: number, w: number, h: number, r: number, seg = 6): V2[] {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  if (!r) return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  const pts: V2[] = [];
  const corner = (cx: number, cy: number, a0: number) => {
    for (let i = 0; i <= seg; i++) {
      const a = a0 + (i / seg) * (Math.PI / 2);
      pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
    }
  };
  corner(x + w - r, y + r, -Math.PI / 2);
  corner(x + w - r, y + h - r, 0);
  corner(x + r, y + h - r, Math.PI / 2);
  corner(x + r, y + r, Math.PI);
  return pts;
}

export function circle(cx: number, cy: number, r: number, n = 48): V2[] {
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)] as V2;
  });
}

/** Closed Catmull-Rom curve through the points: soft, organic outlines from a few control points. */
export function smooth(ctrl: V2[], perSeg = 8): V2[] {
  const n = ctrl.length;
  const out: V2[] = [];
  for (let i = 0; i < n; i++) {
    const p0 = ctrl[(i - 1 + n) % n], p1 = ctrl[i], p2 = ctrl[(i + 1) % n], p3 = ctrl[(i + 2) % n];
    for (let k = 0; k < perSeg; k++) {
      const t = k / perSeg, t2 = t * t, t3 = t2 * t;
      const f = (a: number, b: number, c: number, d: number) =>
        0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  return out;
}

/** Keeps every point inside the box: smooth curves may swing slightly past their control points. */
export const clamp = (pts: V2[], x0: number, x1: number, y0: number, y1: number): V2[] =>
  pts.map(([x, y]) => [Math.min(x1, Math.max(x0, x)), Math.min(y1, Math.max(y0, y))]);

export const move = (pts: V2[], dx: number, dy: number, k = 1): V2[] => pts.map(([x, y]) => [dx + x * k, dy + y * k]);

function hull(points: V2[]): V2[] {
  const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (p.length < 3) return p;
  const cross = (o: V2, a: V2, b: V2) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lower: V2[] = [];
  for (const pt of p) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], pt) <= 0) lower.pop();
    lower.push(pt);
  }
  const upper: V2[] = [];
  for (const pt of [...p].reverse()) {
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], pt) <= 0) upper.pop();
    upper.push(pt);
  }
  return [...lower.slice(0, -1), ...upper.slice(0, -1)];
}

/* ---------------- projection ---------------- */

type Shape = { polys: V2[][]; closed: boolean; dist: number };

/** Author coordinates of a view → view space (u to the right, v upwards). */
export function toView(view: ViewName, p: V2): V2 {
  switch (view) {
    case "front":
    case "top":
      return [p[0], p[1]];
    case "bottom":
      return [p[0], -p[1]];
    case "side":
      return [-p[0], p[1]];
  }
}

/** A 3D point → view space, plus its distance from the viewer (bigger = farther). */
function proj(view: ViewName, [x, y, z]: V3): { p: V2; dist: number } {
  switch (view) {
    case "front":
      return { p: [x, z], dist: y };
    case "top":
      return { p: [x, y], dist: -z };
    case "bottom":
      return { p: [x, -y], dist: z };
    case "side":
      return { p: [-y, z], dist: x };
  }
}

function partBounds(part: Part): { min: V3; max: V3 } {
  const pts = partPoints(part);
  const min: V3 = [Infinity, Infinity, Infinity], max: V3 = [-Infinity, -Infinity, -Infinity];
  for (const p of pts) {
    for (let i = 0; i < 3; i++) {
      min[i] = Math.min(min[i], p[i]);
      max[i] = Math.max(max[i], p[i]);
    }
  }
  return { min, max };
}

/** Points that outline a part in 3D (used for bounds and the isometric view). */
function partPoints(part: Part): V3[] {
  switch (part.kind) {
    case "box": {
      const [x, y, z] = part.at, [w, d, h] = part.size;
      const out: V3[] = [];
      for (const dx of [0, w]) for (const dy of [0, d]) for (const dz of [0, h]) out.push([x + dx, y + dy, z + dz]);
      return out;
    }
    case "cyl": {
      const out: V3[] = [];
      for (const [a, b] of circle(0, 0, part.r, 24)) {
        for (const t of [0, part.len]) {
          const [x, y, z] = part.at;
          if (part.axis === "z") out.push([x + a, y + b, z + t]);
          if (part.axis === "x") out.push([x + t, y + a, z + b]);
          if (part.axis === "y") out.push([x + a, y + t, z + b]);
        }
      }
      return out;
    }
    case "prism":
      return part.path.flatMap(([a, b]) =>
        [part.from, part.to].map((t): V3 => (part.plane === "xy" ? [a, b, t] : part.plane === "xz" ? [a, t, b] : [t, a, b])),
      );
    case "line":
      return part.pts;
  }
}

function project(part: Part, view: ViewName): Shape {
  const b = partBounds(part);
  const centre: V3 = [(b.min[0] + b.max[0]) / 2, (b.min[1] + b.max[1]) / 2, (b.min[2] + b.max[2]) / 2];
  const dist = proj(view, centre).dist;
  const P = (p: V3) => proj(view, p).p;
  const boxOutline = (): V2[] => {
    const pts = [
      P([b.min[0], b.min[1], b.min[2]]),
      P([b.max[0], b.max[1], b.max[2]]),
    ];
    const u0 = Math.min(pts[0][0], pts[1][0]), u1 = Math.max(pts[0][0], pts[1][0]);
    const v0 = Math.min(pts[0][1], pts[1][1]), v1 = Math.max(pts[0][1], pts[1][1]);
    return rrect(u0, v0, u1 - u0, v1 - v0, 0);
  };
  switch (part.kind) {
    case "box": {
      if ((view === "top" || view === "bottom") && part.r) {
        const [x, y] = part.at, [w, d] = part.size;
        const pts = rrect(x, y, w, d, part.r).map(([a, c]) => P([a, c, 0]));
        return { polys: [pts], closed: true, dist };
      }
      return { polys: [boxOutline()], closed: true, dist };
    }
    case "cyl": {
      const faceOn = (part.axis === "z" && (view === "top" || view === "bottom")) || (part.axis === "x" && view === "side") || (part.axis === "y" && view === "front");
      if (faceOn) {
        const [x, y, z] = part.at;
        const c = part.axis === "z" ? P([x, y, z]) : part.axis === "x" ? P([x, y, z]) : P([x, y, z]);
        const polys = [circle(c[0], c[1], part.r)];
        if (part.ri) polys.push(circle(c[0], c[1], part.ri).reverse());
        return { polys, closed: true, dist };
      }
      return { polys: [boxOutline()], closed: true, dist };
    }
    case "prism": {
      const inPlane = (part.plane === "xy" && (view === "top" || view === "bottom")) || (part.plane === "xz" && view === "front") || (part.plane === "yz" && view === "side");
      if (inPlane) {
        const pts = part.path.map(([a, c]) => P(part.plane === "xy" ? [a, c, part.from] : part.plane === "xz" ? [a, part.from, c] : [part.from, a, c]));
        return { polys: [pts], closed: true, dist };
      }
      return { polys: [boxOutline()], closed: true, dist };
    }
    case "line":
      return { polys: [part.pts.map(P)], closed: false, dist };
  }
}

/* ---------------- isometric thumbnail ---------------- */

const ISO_C = Math.cos(Math.PI / 6), ISO_S = Math.sin(Math.PI / 6);
const isoP = ([x, y, z]: V3): V2 => [(x + y) * ISO_C, z + (y - x) * ISO_S];
const isoDepth = ([x, y, z]: V3) => x - y + 2 * z; // bigger = nearer the viewer

function isoFaces(spec: DrawingSpec): { poly: V2[]; near?: V2[]; edges?: V2[][]; depth: number; open?: boolean }[] {
  return spec.parts
    .map((part) => {
      const pts = partPoints(part);
      const b = partBounds(part);
      const depth = isoDepth([(b.min[0] + b.max[0]) / 2, (b.min[1] + b.max[1]) / 2, (b.min[2] + b.max[2]) / 2]);
      if (part.kind === "line") return { poly: pts.map(isoP), depth, open: true };
      const face = { poly: hull(pts.map(isoP)), depth } as { poly: V2[]; near?: V2[]; edges?: V2[][]; depth: number };
      if (part.kind === "box" && !part.r) {
        // the three edges that meet at the corner nearest the viewer
        const c: V3 = [b.max[0], b.min[1], b.max[2]];
        face.edges = [
          [isoP(c), isoP([b.min[0], c[1], c[2]])],
          [isoP(c), isoP([c[0], b.max[1], c[2]])],
          [isoP(c), isoP([c[0], c[1], b.min[2]])],
        ];
      }
      if (part.kind === "prism") {
        const near = part.plane === "xz" ? part.from : part.to; // xz: front face is at the smaller y
        face.near = part.path.map(([a, c]) => isoP(part.plane === "xy" ? [a, c, near] : part.plane === "xz" ? [a, near, c] : [near, a, c]));
      }
      return face;
    })
    .sort((a, b) => a.depth - b.depth);
}

/* ---------------- text measuring ---------------- */

export function textBox(t: TextItem): Rect {
  const w = t.text.length * t.size * CHAR_W, h = t.size;
  if (t.rotate) {
    // rotated -90°: reads bottom → top, the baseline is at x
    const y0 = t.anchor === "middle" ? t.y - w / 2 : t.anchor === "end" ? t.y : t.y - w;
    return { x: t.x - h, y: y0, w: h, h: w };
  }
  const x0 = t.anchor === "middle" ? t.x - w / 2 : t.anchor === "end" ? t.x - w : t.x;
  return { x: x0, y: t.y - h, w, h };
}

export const overlap = (a: Rect, b: Rect, pad = 0) =>
  a.x < b.x + b.w + pad && b.x < a.x + a.w + pad && a.y < b.y + b.h + pad && b.y < a.y + a.h + pad;

/* ---------------- the sheet ---------------- */

type Bounds = { u0: number; u1: number; v0: number; v1: number };

/** Overall size of the piece in mm: length (x) × depth (y) × height (z). */
export function drawingSize(spec: DrawingSpec) {
  const { min, max } = modelBounds(spec);
  return { l: Math.round(max[0] - min[0]), d: Math.round(max[1] - min[1]), h: Math.round(max[2] - min[2]) };
}

function modelBounds(spec: DrawingSpec) {
  const min: V3 = [Infinity, Infinity, Infinity], max: V3 = [-Infinity, -Infinity, -Infinity];
  for (const part of spec.parts) {
    const b = partBounds(part);
    for (let i = 0; i < 3; i++) {
      min[i] = Math.min(min[i], b.min[i]);
      max[i] = Math.max(max[i], b.max[i]);
    }
  }
  return { min, max };
}

function viewBounds(view: ViewName, min: V3, max: V3): Bounds {
  switch (view) {
    case "front":
      return { u0: min[0], u1: max[0], v0: min[2], v1: max[2] };
    case "top":
      return { u0: min[0], u1: max[0], v0: min[1], v1: max[1] };
    case "bottom":
      return { u0: min[0], u1: max[0], v0: -max[1], v1: -min[1] };
    case "side":
      return { u0: -max[1], u1: -min[1], v0: min[2], v1: max[2] };
  }
}

/** Dimensions of a view, with the overall ones added on the outside. */
function allDims(spec: DrawingSpec, view: ViewName, b: Bounds): Dim[] {
  const own = (spec.dims ?? []).filter((d) => d.view === view);
  const lvl = (side: Dim["side"]) => Math.max(-1, ...own.filter((d) => d.side === side).map((d) => d.level ?? 0)) + 1;
  const back = (p: V2): V2 => (view === "bottom" ? [p[0], -p[1]] : view === "side" ? [-p[0], p[1]] : p); // view → author
  const overall: Dim[] = [];
  if (view === "front") {
    overall.push({ view, a: back([b.u0, b.v0]), b: back([b.u1, b.v0]), side: "below", level: lvl("below") });
    overall.push({ view, a: back([b.u0, b.v0]), b: back([b.u0, b.v1]), side: "left", level: lvl("left") });
  }
  if (view === "side") overall.push({ view, a: back([b.u0, b.v0]), b: back([b.u1, b.v0]), side: "below", level: lvl("below") });
  if (view === "top") overall.push({ view, a: back([b.u0, b.v0]), b: back([b.u0, b.v1]), side: "left", level: lvl("left") });
  return [...own, ...overall];
}

/** Room each side of a view needs for its dimensions (paper mm). */
function bands(dims: Dim[]) {
  const need = (side: Dim["side"]) => {
    const ds = dims.filter((d) => d.side === side);
    return ds.length ? FIRST + Math.max(...ds.map((d) => d.level ?? 0)) * STEP + FONT + 3 : 4;
  };
  return { below: need("below"), above: need("above") + LABEL_FONT + 4, left: need("left"), right: need("right") };
}

type Placement = Record<ViewName, Rect>;

/** First-angle arrangement: view from below above the front view, top view under it, left view to the right. */
function arrangeISO(sz: Record<ViewName, { w: number; h: number }>, bd: Record<ViewName, ReturnType<typeof bands>>): { place: Placement; w: number; h: number } {
  const colL = Math.max(bd.front.left, bd.top.left, bd.bottom.left);
  const col1w = Math.max(sz.front.w, sz.top.w, sz.bottom.w);
  const gap12 = Math.max(bd.front.right, bd.top.right, bd.bottom.right) + bd.side.left;
  const x1 = colL, x2 = colL + col1w + gap12;
  const yB = bd.bottom.above;
  const yF = yB + sz.bottom.h + bd.bottom.below + Math.max(bd.front.above, bd.side.above);
  const yT = yF + Math.max(sz.front.h, sz.side.h) + Math.max(bd.front.below, bd.side.below) + bd.top.above;
  const w = x2 + sz.side.w + bd.side.right;
  const h = yT + sz.top.h + bd.top.below;
  return {
    place: {
      bottom: { x: x1, y: yB, ...sz.bottom },
      front: { x: x1, y: yF, ...sz.front },
      side: { x: x2, y: yF, ...sz.side },
      top: { x: x1, y: yT, ...sz.top },
    },
    w,
    h,
  };
}

/** Compact arrangement for flat pieces: front | left view on top, top view | view from below underneath (both labelled). */
function arrangeCompact(sz: Record<ViewName, { w: number; h: number }>, bd: Record<ViewName, ReturnType<typeof bands>>): { place: Placement; w: number; h: number } {
  const colL = Math.max(bd.front.left, bd.top.left);
  const col1w = Math.max(sz.front.w, sz.top.w);
  const gap = Math.max(bd.front.right, bd.top.right) + Math.max(bd.side.left, bd.bottom.left);
  const x2 = colL + col1w + gap;
  const yF = Math.max(bd.front.above, bd.side.above);
  const yT = yF + Math.max(sz.front.h, sz.side.h) + Math.max(bd.front.below, bd.side.below) + Math.max(bd.top.above, bd.bottom.above);
  const w = x2 + Math.max(sz.side.w + bd.side.right, sz.bottom.w + bd.bottom.right);
  const h = yT + Math.max(sz.top.h + bd.top.below, sz.bottom.h + bd.bottom.below);
  return {
    place: {
      front: { x: colL, y: yF, ...sz.front },
      side: { x: x2, y: yF, ...sz.side },
      top: { x: colL, y: yT, ...sz.top },
      bottom: { x: x2, y: yT, ...sz.bottom },
    },
    w,
    h,
  };
}

const VIEWS: ViewName[] = ["front", "top", "side", "bottom"];

export function layoutSheet(spec: DrawingSpec, info: { name: string; material: string; finish: string; date: string }): SheetLayout {
  const { min, max } = modelBounds(spec);
  const vb = Object.fromEntries(VIEWS.map((v) => [v, viewBounds(v, min, max)])) as Record<ViewName, Bounds>;
  const dimsOf = Object.fromEntries(VIEWS.map((v) => [v, allDims(spec, v, vb[v])])) as Record<ViewName, Dim[]>;
  const bd = Object.fromEntries(VIEWS.map((v) => [v, bands(dimsOf[v])])) as Record<ViewName, ReturnType<typeof bands>>;

  const inner = { x: SHEET.border, y: SHEET.border, w: SHEET.w - 2 * SHEET.border, h: SHEET.h - 2 * SHEET.border };
  const titleRect: Rect = { x: SHEET.w - SHEET.border - TITLE.w, y: SHEET.h - SHEET.border - TITLE.h, w: TITLE.w, h: TITLE.h };

  let chosen: { s: number; place: Placement } | null = null;
  for (const s of SCALES) {
    const sz = Object.fromEntries(VIEWS.map((v) => [v, { w: (vb[v].u1 - vb[v].u0) / s, h: (vb[v].v1 - vb[v].v0) / s }])) as Record<ViewName, { w: number; h: number }>;
    for (const arrange of [arrangeISO, arrangeCompact]) {
      const a = arrange(sz, bd);
      if (a.w > inner.w - 8 || a.h > inner.h - 8) continue;
      // centre the composition, then make sure no view runs into the title block
      const ox = inner.x + (inner.w - a.w) / 2, oy = inner.y + (inner.h - a.h) / 2;
      const place = Object.fromEntries(VIEWS.map((v) => [v, { ...a.place[v], x: a.place[v].x + ox, y: a.place[v].y + oy }])) as Placement;
      const frames = VIEWS.map((v) => frameOf(place[v], bd[v]));
      if (frames.some((f) => overlap(f, titleRect, 2))) {
        // try pushing everything up-left as far as the border allows
        const sx = ox - inner.x - 4, sy = oy - inner.y - 4;
        const shifted = Object.fromEntries(VIEWS.map((v) => [v, { ...place[v], x: place[v].x - sx, y: place[v].y - sy }])) as Placement;
        if (VIEWS.some((v) => overlap(frameOf(shifted[v], bd[v]), titleRect, 2))) continue;
        chosen = { s, place: shifted };
      } else chosen = { s, place };
      break;
    }
    if (chosen) break;
  }
  if (!chosen) throw new Error(`Drawing of "${info.name}" does not fit on the sheet at any scale`);
  const { s, place } = chosen;

  const views = VIEWS.map((v) => buildView(spec, v, place[v], vb[v], s, dimsOf[v], bd[v]));

  // isometric thumbnail in the top-right corner, if there is room
  let iso: SheetLayout["iso"];
  for (const [w, h] of [[72, 54], [56, 42], [44, 33]]) {
    const rect = { x: SHEET.w - SHEET.border - w - 3, y: SHEET.border + 3, w, h };
    if (views.some((v) => overlap(v.frame, rect, 2))) continue;
    iso = { rect, faces: isoDrawing(spec, rect) };
    break;
  }

  return {
    scale: s,
    scaleText: scaleLabel(s),
    views,
    iso,
    title: titleBlock(titleRect, info, scaleLabel(s)),
    size: { l: Math.round(max[0] - min[0]), d: Math.round(max[1] - min[1]), h: Math.round(max[2] - min[2]) },
  };
}

function frameOf(r: Rect, b: ReturnType<typeof bands>): Rect {
  return { x: r.x - b.left, y: r.y - b.above, w: r.w + b.left + b.right, h: r.h + b.above + b.below };
}

const pathOf = (polys: V2[][], closed: boolean) =>
  polys.map((p) => "M" + p.map(([x, y]) => `${r2(x)} ${r2(y)}`).join("L") + (closed ? "Z" : "")).join("");

function buildView(spec: DrawingSpec, view: ViewName, rect: Rect, b: Bounds, s: number, dims: Dim[], band: ReturnType<typeof bands>): ViewOut {
  const toPaper = ([u, v]: V2): V2 => [rect.x + (u - b.u0) / s, rect.y + (b.v1 - v) / s];
  const A = (p: V2) => toPaper(toView(view, p)); // author point → paper

  const shapes = spec.parts.map((p) => project(p, view)).sort((a, c) => c.dist - a.dist);
  const solids = shapes.filter((sh) => sh.closed).map((sh) => pathOf(sh.polys.map((poly) => poly.map(toPaper)), true));
  const lines = shapes.filter((sh) => !sh.closed).map((sh) => pathOf(sh.polys.map((poly) => poly.map(toPaper)), false));

  const thin: string[] = [];
  const centers: string[] = [];
  const styled = (style: LineStyle | undefined, d: string) => (style === "center" ? centers : style === "visible" ? lines : thin).push(d);
  for (const e of (spec.extras ?? []).filter((x) => x.view === view)) styled(e.style, extraPath(e, A));

  // centre lines of cylinders
  for (const part of spec.parts) {
    if (part.kind !== "cyl") continue;
    const [x, y, z] = part.at;
    const faceOn = (part.axis === "z" && (view === "top" || view === "bottom")) || (part.axis === "x" && view === "side") || (part.axis === "y" && view === "front");
    const ext = 2.5 * s;
    if (faceOn) {
      const c = proj(view, [x, y, z]).p;
      const R = part.r + ext;
      centers.push(pathOf([[toPaper([c[0] - R, c[1]]), toPaper([c[0] + R, c[1]])], [[...toPaper([c[0], c[1] - R])], toPaper([c[0], c[1] + R])]], false));
    } else {
      const end: V3 = part.axis === "z" ? [x, y, z + part.len] : part.axis === "x" ? [x + part.len, y, z] : [x, y + part.len, z];
      const p0 = proj(view, [x, y, z]).p, p1 = proj(view, end).p;
      const len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
      if (len < 1e-6) continue;
      const ux = (p1[0] - p0[0]) / len, uy = (p1[1] - p0[1]) / len;
      centers.push(pathOf([[toPaper([p0[0] - ux * ext, p0[1] - uy * ext]), toPaper([p1[0] + ux * ext, p1[1] + uy * ext])]], false));
    }
  }

  const dimOut = dims.map((d) => buildDim(d, A, rect));
  const notes = (spec.notes ?? []).filter((n) => n.view === view).map((n) => buildNote(n, A));
  const frame = frameOf(rect, band);
  const label: TextItem = { x: rect.x + rect.w / 2, y: frame.y + LABEL_FONT, text: VIEW_LABEL[view], size: LABEL_FONT, anchor: "middle", group: "labels" };

  return { name: view, rect, frame, solids, showHidden: spec.hidden?.[view] ?? true, lines, thin, centers, dims: dimOut, notes, label };
}

function extraPath(e: Extra, A: (p: V2) => V2): string {
  if (e.kind === "poly") return pathOf([e.pts.map(A)], !!e.closed);
  if (e.kind === "rrect") return pathOf([rrect(e.at[0], e.at[1], e.size[0], e.size[1], e.r).map(A)], true);
  return pathOf([circle(e.at[0], e.at[1], e.r, 32).map(A)], true);
}

function arrowHead(tip: V2, dx: number, dy: number): string {
  // dx, dy: unit vector pointing from the tip back along the line
  const bx = tip[0] + dx * ARROW, by = tip[1] + dy * ARROW;
  const w = ARROW * 0.3;
  return `M${r2(tip[0])} ${r2(tip[1])}L${r2(bx - dy * w)} ${r2(by + dx * w)}L${r2(bx + dy * w)} ${r2(by - dx * w)}Z`;
}

function buildDim(d: Dim, A: (p: V2) => V2, rect: Rect): DimOut {
  const pa = A(d.a), pb = A(d.b);
  const off = FIRST + (d.level ?? 0) * STEP;
  const horizontal = d.side === "below" || d.side === "above";
  let lines = "", arrows = "";
  let text: TextItem;
  if (horizontal) {
    const y = d.side === "below" ? rect.y + rect.h + off : rect.y - off;
    const sign = d.side === "below" ? 1 : -1;
    const [x0, x1] = [Math.min(pa[0], pb[0]), Math.max(pa[0], pb[0])];
    for (const p of [pa, pb]) lines += `M${r2(p[0])} ${r2(p[1] + sign * 1.2)}L${r2(p[0])} ${r2(y + sign * 1.8)}`;
    const mm = Math.abs(d.b[0] - d.a[0]);
    const tw = String(Math.round(mm)).length * FONT * CHAR_W;
    if (x1 - x0 >= ARROW * 2 + 1) {
      lines += `M${r2(x0)} ${r2(y)}L${r2(x1)} ${r2(y)}`;
      arrows += arrowHead([x0, y], 1, 0) + arrowHead([x1, y], -1, 0);
    } else {
      // short span: arrows outside, pointing in
      lines += `M${r2(x0 - ARROW - 2)} ${r2(y)}L${r2(x1 + ARROW + 2)} ${r2(y)}`;
      arrows += arrowHead([x0, y], -1, 0) + arrowHead([x1, y], 1, 0);
    }
    const fits = x1 - x0 >= tw + 2;
    text = { x: fits ? (x0 + x1) / 2 : x1 + ARROW + 3, y: y - 1, text: String(Math.round(mm)), mm, size: FONT, anchor: fits ? "middle" : "start", group: "dims" };
  } else {
    const x = d.side === "right" ? rect.x + rect.w + off : rect.x - off;
    const sign = d.side === "right" ? 1 : -1;
    const [y0, y1] = [Math.min(pa[1], pb[1]), Math.max(pa[1], pb[1])];
    for (const p of [pa, pb]) lines += `M${r2(p[0] + sign * 1.2)} ${r2(p[1])}L${r2(x + sign * 1.8)} ${r2(p[1])}`;
    const mm = Math.abs(d.b[1] - d.a[1]);
    const tw = String(Math.round(mm)).length * FONT * CHAR_W;
    if (y1 - y0 >= ARROW * 2 + 1) {
      lines += `M${r2(x)} ${r2(y0)}L${r2(x)} ${r2(y1)}`;
      arrows += arrowHead([x, y0], 0, 1) + arrowHead([x, y1], 0, -1);
    } else {
      lines += `M${r2(x)} ${r2(y0 - ARROW - 2)}L${r2(x)} ${r2(y1 + ARROW + 2)}`;
      arrows += arrowHead([x, y0], 0, -1) + arrowHead([x, y1], 0, 1);
    }
    const fits = y1 - y0 >= tw + 2;
    text = { x: x - 1, y: fits ? (y0 + y1) / 2 : y0 - ARROW - 3, text: String(Math.round(mm)), mm, size: FONT, rotate: -90, anchor: fits ? "middle" : "start", group: "dims" };
  }
  return { lines, arrows, text };
}

function buildNote(n: Note, A: (p: V2) => V2): { line: string; text: TextItem } {
  const p = A(n.at);
  const q: V2 = [p[0] + n.dir[0], p[1] - n.dir[1]];
  const right = n.dir[0] >= 0;
  const shelf: V2 = [q[0] + (right ? 2 : -2), q[1]];
  const line = `M${r2(p[0])} ${r2(p[1])}L${r2(q[0])} ${r2(q[1])}L${r2(shelf[0])} ${r2(shelf[1])}`;
  const value = n.radius ?? n.diameter;
  const prefix = n.radius != null ? "R" : n.diameter != null ? "Ø" : undefined;
  const label = value != null ? `${prefix}${Math.round(value)}` : (n.text ?? "");
  return {
    line,
    text: { x: shelf[0] + (right ? 1 : -1), y: q[1] + 1.1, text: label, size: FONT, anchor: right ? "start" : "end", group: "dims", mm: value, prefix },
  };
}

function isoDrawing(spec: DrawingSpec, rect: Rect): { d: string; edges?: string }[] {
  const faces = isoFaces(spec);
  const all = faces.flatMap((f) => f.poly);
  const xs = all.map((p) => p[0]), ys = all.map((p) => p[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const k = Math.min((rect.w - 6) / (x1 - x0 || 1), (rect.h - 6) / (y1 - y0 || 1));
  const ox = rect.x + (rect.w - (x1 - x0) * k) / 2, oy = rect.y + (rect.h - (y1 - y0) * k) / 2;
  const T = ([x, y]: V2): V2 => [ox + (x - x0) * k, oy + (y1 - y) * k];
  return faces.map((f) => ({
    d: pathOf([f.poly.map(T)], !f.open) + (f.near ? pathOf([f.near.map(T)], true) : ""),
    edges: f.edges ? pathOf(f.edges.map((e) => e.map(T)), false) : undefined,
  }));
}

function titleBlock(rect: Rect, info: { name: string; material: string; finish: string; date: string }, scale: string) {
  const { x, y, w, h } = rect;
  const c1 = x + 40, c2 = x + 92;
  const rows = [y + 10, y + 20, y + 30];
  const lines =
    `M${x} ${y}h${w}v${h}h${-w}Z` +
    rows.map((ry) => `M${x} ${ry}h${w}`).join("") +
    `M${c1} ${y + 10}V${y + 30}M${c2} ${y + 10}V${y + 30}`;
  const t = (tx: number, ty: number, text: string, size = 2.6, anchor: TextItem["anchor"] = "start"): TextItem => ({ x: tx, y: ty, text, size, anchor, group: "title" });
  const name = info.name.length > 46 ? info.name.slice(0, 45) + "…" : info.name;
  const mat = info.material.length > 30 ? info.material.slice(0, 29) + "…" : info.material;
  const fin = info.finish.length > 30 ? info.finish.slice(0, 29) + "…" : info.finish;
  const texts = [
    t(x + 3, y + 7, "de.lemn", 4.2),
    t(x + 26, y + 7, name.toUpperCase(), 3),
    t(x + 3, y + 14, "SCARA", 1.8), t(x + 3, y + 18.2, scale, 3),
    t(c1 + 3, y + 14, "MATERIAL", 1.8), t(c1 + 3, y + 18.2, mat, 2.4),
    t(c2 + 3, y + 14, "UNITĂȚI", 1.8), t(c2 + 3, y + 18.2, "mm", 3),
    t(x + 3, y + 24, "PROIECȚIE", 1.8), t(x + 17, y + 28.2, "ISO E", 2.4),
    t(c1 + 3, y + 24, "FINISAJ", 1.8), t(c1 + 3, y + 28.2, fin, 2.4),
    t(c2 + 3, y + 24, "PLANȘA · DATA", 1.8), t(c2 + 3, y + 28.2, `1/1 · ${info.date}`, 2.4),
    t(x + 3, y + 36.4, "Dimensiuni standard: se adaptează la comandă.", 2.6),
  ];
  // first-angle projection symbol (ISO 5456-2): the truncated cone, narrow end to the left, and to its
  // right the view from its left end (two circles)
  const sx = x + 3, sy = y + 25.5;
  const symbol =
    `M${sx} ${sy + 0.8}L${sx + 6} ${sy}L${sx + 6} ${sy + 4}L${sx} ${sy + 3.2}Z` +
    pathOf([circle(sx + 10, sy + 2, 2, 20), circle(sx + 10, sy + 2, 1.2, 16)], true);
  return { rect, lines, texts, symbol };
}
