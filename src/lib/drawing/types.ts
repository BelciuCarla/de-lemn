/**
 * Data model of a technical drawing. Every product is described in millimetres with simple
 * solid parts; the layout code (./layout.ts) projects them to the four views of an ISO sheet.
 *
 * Axes: x = length (left → right in the front view), y = depth (front → back), z = height.
 * The front of the piece is at the smallest y.
 */
export type V2 = [number, number];
export type V3 = [number, number, number];

export type ViewName = "front" | "top" | "side" | "bottom";

export type Part =
  /** Rectangular block from `at` (min corner) with `size` [x, y, z]; `r` rounds its corners seen from above. */
  | { kind: "box"; at: V3; size: V3; r?: number }
  /** Cylinder (disc, leg, ring when `ri` is set) whose base centre is `at`, along `axis`. */
  | { kind: "cyl"; axis: "x" | "y" | "z"; at: V3; r: number; len: number; ri?: number }
  /**
   * An outline drawn in one plane and pushed straight along the third axis between `from` and `to`:
   * "xy" = outline seen from above, pushed up along z; "xz" = outline seen from the front, pushed back
   * along y; "yz" = outline seen from the side, pushed along x.
   */
  | { kind: "prism"; plane: "xy" | "xz" | "yz"; path: V2[]; from: number; to: number }
  /** Thin item such as a rope: a polyline, never filled. */
  | { kind: "line"; pts: V3[] };

/**
 * Points given for one view use that view's own plane:
 * front [x, z] · top [x, y] · bottom [x, y] · side [y, z].
 */
export type LineStyle = "visible" | "thin" | "center";
export type Extra =
  | { view: ViewName; kind: "poly"; pts: V2[]; closed?: boolean; style?: LineStyle }
  | { view: ViewName; kind: "rrect"; at: V2; size: V2; r: number; style?: LineStyle }
  | { view: ViewName; kind: "circle"; at: V2; r: number; style?: LineStyle };

/**
 * A dimension between two points of one view. Horizontal when placed below/above the view
 * (measures the x distance), vertical when placed left/right (measures the y distance).
 * `level` 0 is the row nearest the piece; higher levels sit further out.
 */
export type Dim = { view: ViewName; a: V2; b: V2; side: "below" | "above" | "left" | "right"; level?: number };

/**
 * A leader with a label: a radius (R30), a diameter (Ø10) or a short text. `dir` is where the label
 * sits, in millimetres on paper from the point (x to the right, y upwards).
 */
export type Note = { view: ViewName; at: V2; dir: V2; text?: string; radius?: number; diameter?: number };

export type DrawingSpec = {
  parts: Part[];
  extras?: Extra[];
  dims?: Dim[];
  notes?: Note[];
  /** Hidden edges (dashed) are drawn in every view unless switched off here. */
  hidden?: Partial<Record<ViewName, boolean>>;
};
