import type { Category, ImageKey, OrderStatus, Product, StoreState } from "./types";

export const CATEGORIES: Category[] = ["Crăciun", "Mobilier", "Decor", "Bucătărie", "Personalizate", "Sport și hobby"];

/** Photo library the admin can pick from (files live in /public/img). */
export const IMAGE_LIBRARY: Record<ImageKey, string> = {
  iesle: "Iesle",
  masa: "Masă / birou",
  stand: "Noptieră",
  inele: "Inele",
  hangboard: "Hangboard",
  dotart: "Tablou CNC",
  board: "Tocător",
  platter: "Platou",
  plaque: "Plăcuță",
  box: "Cutie",
  clock: "Ceas",
  coasters: "Suporturi pahar",
  keys: "Suport chei",
  engrave: "Detaliu frezat",
  workshop: "Atelier",
};

/** Products that have a 3D model in /public/models/<key>.glb */
export const MODEL_KEYS = new Set<string>([
  "stand", "board", "platter", "plaque", "box", "masa", "hangboard", "clock", "coasters", "inele", "iesle", "dotart",
]);

/** Starting camera angle per model (flat objects are seen from above). */
export const MODEL_ORBIT: Record<string, string> = {
  board: "-20deg 42deg auto",
  platter: "-20deg 40deg auto",
  clock: "-20deg 38deg auto",
  coasters: "-20deg 50deg auto",
  box: "-25deg 50deg auto",
  inele: "-20deg 60deg auto",
  dotart: "-18deg 82deg auto",
};
export const DEFAULT_ORBIT = "-30deg 72deg auto";

export const isLibraryImage = (img: string): img is ImageKey => img in IMAGE_LIBRARY;

/** URL of a product photo: a library file, an external storage URL, or a data: URL. */
export function imageSrc(img: string | undefined): string {
  if (img && (img.startsWith("data:image/") || img.startsWith("https://") || img.startsWith("http://"))) {
    return img;
  }
  return img && isLibraryImage(img) ? `/img/${img}.jpg` : "/img/placeholder.svg";
}

export const has3d = (p?: Pick<Product, "img" | "modelUrl"> | null) =>
  !!p && (!!p.modelUrl || MODEL_KEYS.has(p.img));

export function modelSrc(keyOrUrl: string): string {
  if (
    keyOrUrl.startsWith("https://") ||
    keyOrUrl.startsWith("http://") ||
    keyOrUrl.startsWith("/") ||
    keyOrUrl.startsWith("data:")
  ) {
    return keyOrUrl;
  }
  return `/models/${keyOrUrl}.glb`;
}

export const STATUSES: OrderStatus[] = ["nou", "discutat", "în lucru", "gata"];
export const STATUS_LABEL: Record<OrderStatus, string> = {
  nou: "Primită",
  discutat: "Discutată cu Markus",
  "în lucru": "În lucru",
  gata: "Gata de livrare",
};

export const GALLERY: { img: ImageKey; title: string; sub: string }[] = [
  { img: "iesle", title: "Iesle de Crăciun", sub: "siluete simple din lemn masiv" },
  { img: "masa", title: "Mese și birouri din stejar", sub: "blat masiv, uleiat" },
  { img: "engrave", title: "Detalii frezate CNC", sub: "ornamente în lemn de stejar" },
  { img: "inele", title: "Inele strunjite", sub: "stejar, nuc, cireș" },
  { img: "dotart", title: "Tablouri CNC din puncte", sub: "imaginea ta, din mii de găuri" },
  { img: "hangboard", title: "Hangboard pentru escaladă", sub: "prize frezate, finisaj fin" },
  { img: "workshop", title: "În atelier", sub: "unelte de mână și CNC" },
];

export const MARQUEE = [
  "Iesle de Crăciun", "Mese din stejar masiv", "Inele din lemn", "Tablouri CNC",
  "Tocătoare", "Plăcuțe gravate", "Hangboard-uri", "Comenzi unicat",
];

/** Demo data. Products are sample content based on the workshop's public Instagram. */
export function seedState(): StoreState {
  return {
    next: 1003,
    products: [
      { id: 1, name: "Iesle din lemn", cat: "Crăciun", img: "iesle", desc: "Siluete din lemn masiv: staul, Sfânta Familie, magi, înger și cămilă." },
      { id: 2, name: "Masă din stejar masiv", cat: "Mobilier", img: "masa", desc: "Blat gros, uleiat, cu crăpăturile și nodurile lemnului la vedere." },
      { id: 3, name: "Noptieră cu lamele", cat: "Mobilier", img: "stand", desc: "Sertar și panou cu lamele, făcută pe dimensiunile camerei tale." },
      { id: 4, name: "Inele din lemn", cat: "Personalizate", img: "inele", desc: "Strunjite din stejar, nuc sau cireș, pe mărimea ta." },
      { id: 5, name: "Hangboard pentru escaladă", cat: "Sport și hobby", img: "hangboard", desc: "Prize frezate CNC, finisaj fin pentru antrenamentul degetelor." },
      { id: 6, name: "Tablou CNC din puncte", cat: "Decor", img: "dotart", desc: "Mii de puncte găurite CNC care formează imaginea aleasă de tine." },
      { id: 7, name: "Tocător cu mâner", cat: "Bucătărie", img: "board", desc: "Lemn masiv, colțuri rotunjite, finisat cu ulei alimentar. Se poate grava." },
      { id: 8, name: "Platou din felie de trunchi", cat: "Bucătărie", img: "platter", desc: "Cu marginea de scoarță și inelele lemnului la vedere." },
      { id: 9, name: "Plăcuță cu numele casei", cat: "Personalizate", img: "plaque", desc: "Gravată CNC cu textul și scrisul ales de tine." },
      { id: 10, name: "Cutie pentru amintiri", cat: "Personalizate", img: "box", desc: "Capac gravat cu nume, dată sau un mesaj scurt." },
      { id: 11, name: "Ceas din felie de lemn", cat: "Decor", img: "clock", desc: "Fiecare ceas are alt desen al inelelor." },
      { id: 12, name: "Suporturi de pahar", cat: "Bucătărie", img: "coasters", desc: "Felii subțiri de ramură, șlefuite fin, protejate cu lac mat." },
    ],
    requests: [
      { id: "DL-1001", date: "2026-12-08", name: "Ana (exemplu)", contact: "ana@exemplu.ro", quantity: 1, type: "Plăcuță cu numele casei", size: "40 × 15 cm", msg: "„Casa Ana & Radu”, scris de mână, lemn de cireș.", imgs: [], status: "în lucru" },
      { id: "DL-1002", date: "2026-12-11", name: "Mihai (exemplu)", contact: "0755 555 555", quantity: 1, type: "Iesle din lemn", size: "lățime aprox. 60 cm", msg: "Cadou de Crăciun pentru părinți, dacă se poate până pe 20 decembrie.", imgs: [], status: "nou" },
    ],
  };
}
