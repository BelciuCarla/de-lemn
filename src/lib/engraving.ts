/**
 * Engraving preview: where the text sits on each product photo, and how big it is.
 * Coordinates are in the photo's own space (viewBox 0 0 1168 880).
 */

export type EngraveObject = "board" | "platter" | "plaque" | "box";

export const ENGRAVE_OBJECTS: { value: EngraveObject; label: string }[] = [
  { value: "board", label: "Tocător cu mâner" },
  { value: "platter", label: "Platou din felie de trunchi" },
  { value: "plaque", label: "Plăcuță de agățat" },
  { value: "box", label: "Cutie pentru amintiri" },
];

/** Text centre (x, y), usable width, max size, ink colour and opacity per object. */
export const SPOT: Record<EngraveObject, { x: number; y: number; w: number; base: number; fill: string; op: number }> = {
  board: { x: 470, y: 440, w: 560, base: 120, fill: "#4a2a12", op: 0.8 },
  platter: { x: 574, y: 436, w: 520, base: 120, fill: "#3a1a0a", op: 0.75 },
  plaque: { x: 576, y: 548, w: 640, base: 130, fill: "#3a1a0a", op: 0.75 },
  box: { x: 584, y: 424, w: 620, base: 120, fill: "#140a05", op: 0.65 },
};

/** Fonts: CSS variable from next/font, label, average glyph width in em, weight. */
export const FONTS = [
  { id: "vibes", css: "var(--font-vibes)", label: "Caligrafic", glyph: 0.42, weight: 400 },
  { id: "caveat", css: "var(--font-caveat)", label: "De mână", glyph: 0.42, weight: 600 },
  { id: "serif", css: "var(--font-serif)", label: "Clasic", glyph: 0.48, weight: 600 },
  { id: "cinzel", css: "var(--font-cinzel)", label: "Roman, majuscule", glyph: 0.74, weight: 600 },
  { id: "sans", css: "var(--font-sans)", label: "Modern", glyph: 0.62, weight: 700 },
] as const;
export type FontId = (typeof FONTS)[number]["id"];

export const SIZES = [
  { id: "Mică", k: 0.5, preview: 18 },
  { id: "Medie", k: 0.74, preview: 26 },
  { id: "Mare", k: 1, preview: 36 },
] as const;
export type SizeId = (typeof SIZES)[number]["id"];

export const WOODS = [
  { id: "Stejar", swatch: "#D1B997" },
  { id: "Cireș", swatch: "#B5673F" },
  { id: "Nuc", swatch: "#5E3D26" },
  { id: "Recomandă Markus", swatch: "linear-gradient(135deg,#D1B997 33%,#B5673F 33% 66%,#5E3D26 66%)" },
] as const;
export type WoodId = (typeof WOODS)[number]["id"];

export const MAX_TEXT = 28;

/**
 * Font size for the engraved text: the largest size that fits the object,
 * scaled by the chosen size (Mică 50% · Medie 74% · Mare 100%).
 */
export function engraveFontSize(object: EngraveObject, text: string, font: FontId, size: SizeId): number {
  const spot = SPOT[object];
  const f = FONTS.find((x) => x.id === font)!;
  const k = SIZES.find((x) => x.id === size)!.k;
  const fit = spot.w / (Math.max(1, text.length) * f.glyph);
  return Math.round(Math.min(spot.base * 1.3, fit) * k);
}
