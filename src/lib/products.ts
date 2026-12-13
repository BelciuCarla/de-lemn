/**
 * Everything the product pages need on top of the catalog: the page address (slug) of each
 * product, its specifications and its extra photos.
 */
import { isLibraryImage, seedState } from "./catalog";
import type { ImageKey, Product } from "./types";

/** "Masă din stejar masiv" → "masa-din-stejar-masiv" (no diacritics, only a-z, 0-9 and dashes). */
export function slugify(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[ıİ]/g, "i")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80) || "produs";
}

/**
 * Page address of a product. When two products would get the same address, every product after
 * the first one with that name gets its id appended, so each address is unique and stays the same.
 */
export function productSlug(p: Pick<Product, "id" | "name">, all: Pick<Product, "id" | "name">[] = [p]): string {
  const base = slugify(p.name);
  const first = all.find((x) => slugify(x.name) === base);
  return first && first.id !== p.id ? `${base}-${p.id}` : base;
}

export function findBySlug<T extends Pick<Product, "id" | "name">>(products: T[], slug: string): T | undefined {
  return products.find((p) => productSlug(p, products) === slug);
}

export const productHref = (p: Pick<Product, "id" | "name">, all?: Pick<Product, "id" | "name">[], view?: "3d" | "2d") =>
  `/produs/${productSlug(p, all)}${view ? `?vedere=${view}` : ""}`;

export type ProductDetails = {
  material: string;
  finish: string;
  /** Production time, e.g. "3–4 săptămâni". */
  time: string;
  /** What can be personalised; empty when nothing can. */
  custom: string;
  weight?: string;
  /** Extra photos (library keys) shown after the catalog photo. */
  photos?: ImageKey[];
};

/** Specifications per product photo key. Dimensions come from the drawing data (src/lib/drawings.ts). */
export const PRODUCT_DETAILS: Partial<Record<ImageKey, ProductDetails>> = {
  iesle: { material: "Lemn masiv de tei", finish: "Ulei natural, incolor", time: "2–3 săptămâni", custom: "Numărul de figuri, mărimea, lumina caldă din spate", weight: "≈ 2,5 kg" },
  masa: { material: "Stejar masiv", finish: "Ulei-ceară (hardwax), mat", time: "5–7 săptămâni", custom: "Lungime, lățime, înălțime, forma colțurilor, nuanța uleiului", weight: "≈ 65 kg", photos: ["masa2"] },
  banca: { material: "Stejar masiv cu marginea naturală, piatră de granit", finish: "Ulei-ceară (hardwax), mat", time: "4–6 săptămâni", custom: "Lungime, înălțime, alegerea plăcii și a pietrei", weight: "≈ 45 kg (fără piatră)", photos: ["banca-real"] },
  turn: { material: "Lemn masiv de molid", finish: "Ulei pentru jucării, sigur pentru copii", time: "3–4 săptămâni", custom: "Înălțimea treptelor, gravură CNC pe lateral" , weight: "≈ 9 kg" },
  calut: { material: "Lemn masiv de molid", finish: "Ulei pentru jucării, sigur pentru copii", time: "3–4 săptămâni", custom: "Numele copilului gravat, nuanța uleiului", weight: "≈ 7 kg", photos: ["calut-real"] },
  perete: { material: "Panou din lemn masiv, prize de fag frezate CNC", finish: "Ulei natural, șlefuit fin", time: "4–6 săptămâni", custom: "Mărimea și forma panoului, numărul și așezarea prizelor", weight: "≈ 30 kg", photos: ["perete-real"] },
  hangboard: { material: "Stejar masiv", finish: "Șlefuit fin, fără lac (priză bună)", time: "2–3 săptămâni", custom: "Lățime, adâncimea muchiilor, gravură", weight: "≈ 2 kg", photos: ["hangboard2", "hangboard3"] },
  prize: { material: "Fag, frezat CNC", finish: "Șlefuit de mână, fără lac", time: "2–3 săptămâni", custom: "Formele, mărimea și numărul prizelor", weight: "≈ 1,6 kg setul", photos: ["prize-real", "cnc"] },
  inele: { material: "Stejar, cireș și nuc", finish: "Ulei pentru jucării", time: "1–2 săptămâni", custom: "Esențele, numărul inelelor, mărimea", weight: "≈ 0,5 kg" },
  stand: { material: "Stejar masiv, picioare din nuc", finish: "Ulei-ceară (hardwax), mat", time: "4–5 săptămâni", custom: "Dimensiuni, numărul de sertare, esența picioarelor", weight: "≈ 14 kg" },
  dotart: { material: "Placă din lemn masiv, găurită CNC", finish: "Ulei natural", time: "2–3 săptămâni", custom: "Imaginea, mărimea, densitatea punctelor", weight: "≈ 3 kg" },
  board: { material: "Stejar masiv", finish: "Ulei alimentar", time: "1–2 săptămâni", custom: "Mărimea și textul gravat", weight: "≈ 1,2 kg" },
  platter: { material: "Felie de trunchi (stejar sau nuc)", finish: "Ulei alimentar", time: "1–2 săptămâni", custom: "Diametrul, gravură pe dos", weight: "≈ 2 kg" },
  plaque: { material: "Stejar sau cireș, sfoară de iută", finish: "Ulei pentru exterior", time: "1–2 săptămâni", custom: "Textul, scrisul, esența lemnului", weight: "≈ 0,9 kg" },
  box: { material: "Nuc masiv, încuietoare din alamă", finish: "Ulei-ceară, mat", time: "2–3 săptămâni", custom: "Textul gravat pe capac, esența lemnului", weight: "≈ 1,4 kg", photos: ["box2"] },
  clock: { material: "Felie de lemn, mecanism silențios", finish: "Lac mat", time: "1–2 săptămâni", custom: "Diametrul, cifrele, gravură", weight: "≈ 1,5 kg" },
  coasters: { material: "Felii de ramură", finish: "Lac mat, rezistent la apă", time: "1 săptămână", custom: "Numărul de bucăți, gravură", weight: "≈ 0,4 kg setul" },
};

/**
 * Library key of the piece a product is, used to find its plan, specifications and 3D camera angle.
 * Normally that is its photo key. When the admin uploads its own photo (a URL), the key comes from
 * the standard catalog product with the same name, so the page keeps its plan and specifications.
 */
export function pieceKey(p: Pick<Product, "name" | "img">): ImageKey | undefined {
  if (isLibraryImage(p.img)) return p.img;
  const name = slugify(p.name);
  const match = seedState().products.find((x) => slugify(x.name) === name);
  return match && isLibraryImage(match.img) ? match.img : undefined;
}

/** Photo keys of a product: the catalog photo first, then the extra ones. Uploaded photos (URLs) come alone. */
export function productPhotos(p: Pick<Product, "img">): string[] {
  if (!isLibraryImage(p.img)) return [p.img];
  return [p.img, ...(PRODUCT_DETAILS[p.img]?.photos ?? [])];
}

/** How every piece is made, shown on each product page. */
export const MAKING_STEPS = [
  { title: "Schiță", text: "Stabilim împreună dimensiunile, esența lemnului și detaliile. Primești planul cu cote." },
  { title: "Aprobare", text: "Vezi planul și prețul final. Lucrul începe doar după ce ești de acord." },
  { title: "Execuție", text: "Markus taie, frezează CNC, șlefuiește și uleiază piesa, apoi o ambalează pentru tine." },
];
