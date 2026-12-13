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
  box2: "Cutie, vedere de studio",
  clock: "Ceas",
  coasters: "Suporturi pahar",
  keys: "Suport chei",
  engrave: "Detaliu frezat",
  workshop: "Atelier",
  banca: "Bancă cu piatră",
  turn: "Turn de învățare",
  calut: "Căluț balansoar",
  perete: "Perete de escaladă",
  prize: "Prize de escaladă",
  masa2: "Masă, detaliu colț",
  hangboard2: "Hangboard deasupra ușii",
  hangboard3: "Hangboard în lucru",
  cnc: "Prize frezate CNC",
  cam: "Proiectare CNC",
  "banca-real": "Bancă cu piatră (poză din atelier)",
  "perete-real": "Perete de escaladă (poză din atelier)",
  "prize-real": "Prize de escaladă (poză din atelier)",
  "calut-real": "Căluț balansoar (poză din atelier)",
};

/** Products that have a 3D model in /public/models/<key>.glb */
export const MODEL_KEYS = new Set<string>([
  "stand", "board", "platter", "plaque", "box", "masa", "hangboard", "clock", "coasters", "inele", "iesle", "dotart",
  "banca", "turn", "calut", "perete", "prize",
]);

/** Starting camera angle per model (flat objects are seen from above). */
export const MODEL_ORBIT: Record<string, string> = {
  board: "-20deg 42deg auto",
  platter: "-20deg 40deg auto",
  clock: "-20deg 38deg auto",
  coasters: "-20deg 50deg auto",
  box: "60deg 55deg auto",
  stand: "60deg 75deg auto",
  plaque: "-60deg 80deg auto",
  inele: "-20deg 60deg auto",
  dotart: "-18deg 82deg auto",
  prize: "0deg 50deg auto",
};
export const DEFAULT_ORBIT = "-30deg 72deg auto";

export const isLibraryImage = (img: string): img is ImageKey => img in IMAGE_LIBRARY;

/**
 * Photos of Markus's real pieces: either the original photo, or a cleaner catalog version made
 * with AI from that photo (same piece, tidier background). The rest are provisional AI images.
 */
export const REAL_PHOTOS = new Set<string>([
  "iesle", "masa", "masa2", "inele", "hangboard", "hangboard2", "hangboard3", "banca", "turn", "calut", "perete", "prize", "cnc", "cam",
  "banca-real", "perete-real", "prize-real", "calut-real",
]);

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

/** Real photos from the workshop (Markus's own pictures). */
export const GALLERY: { img: ImageKey; title: string; sub: string }[] = [
  { img: "iesle", title: "Iesle de Crăciun", sub: "siluete din lemn, cu lumină caldă în spate" },
  { img: "banca-real", title: "Bancă din stejar", sub: "blat cu marginea naturală, sprijinit pe piatră" },
  { img: "masa2", title: "Masă din stejar masiv", sub: "colțuri rotunjite, ulei natural" },
  { img: "cam", title: "Proiectare", sub: "traseul frezei, desenat înainte de tăiere" },
  { img: "cnc", title: "Pe CNC", sub: "prizele de escaladă, frezate una câte una" },
  { img: "prize-real", title: "Prize de escaladă", sub: "șlefuite de mână, gata de montat" },
  { img: "perete-real", title: "Perete de escaladă", sub: "pentru camera copiilor" },
  { img: "hangboard3", title: "Hangboard în lucru", sub: "stejar, înainte de finisaj" },
  { img: "hangboard2", title: "Hangboard deasupra ușii", sub: "cu două mânere din lemn" },
  { img: "turn", title: "Turn de învățare", sub: "cu floare gravată CNC pe lateral" },
  { img: "calut-real", title: "Căluț balansoar", sub: "lemn de brad, muchii rotunjite" },
];

/** The moving strip under the hero. Each item opens its product page (`img`) or a section (`href`). */
export const MARQUEE: { label: string; img?: ImageKey; href?: string }[] = [
  { label: "Iesle de Crăciun", img: "iesle" },
  { label: "Mese din stejar masiv", img: "masa" },
  { label: "Pereți de escaladă", img: "perete" },
  { label: "Turnuri de învățare", img: "turn" },
  { label: "Inele din lemn", img: "inele" },
  { label: "Căluți balansoar", img: "calut" },
  { label: "Hangboard-uri", img: "hangboard" },
  { label: "Tablouri CNC", img: "dotart" },
  { label: "Comenzi unicat", href: "#comanda" },
];

/** Demo data. Products are sample content based on the workshop's public Instagram. */
export function seedState(): StoreState {
  return {
    next: 1003,
    // Products with a real workshop photo come first; the others still use provisional AI images.
    products: [
      { id: 1, name: "Iesle din lemn", cat: "Crăciun", img: "iesle", desc: "Siluete din lemn masiv: staul cu stea, Sfânta Familie, magi, păstor, înger și animale." },
      { id: 2, name: "Masă din stejar masiv", cat: "Mobilier", img: "masa", desc: "Blat gros, uleiat, cu colțuri rotunjite și desenul lemnului la vedere." },
      { id: 13, name: "Bancă din stejar cu piatră", cat: "Mobilier", img: "banca", desc: "Blat cu marginea naturală, sprijinit la un capăt pe o piatră masivă. Unicat." },
      { id: 14, name: "Turn de învățare pentru copii", cat: "Mobilier", img: "turn", desc: "Copilul ajunge în siguranță la blatul din bucătărie. Cu gravură CNC pe lateral." },
      { id: 15, name: "Căluț balansoar", cat: "Personalizate", img: "calut", desc: "Din lemn masiv, cu muchii rotunjite. Se poate grava cu numele copilului." },
      { id: 16, name: "Perete de escaladă pentru copii", cat: "Sport și hobby", img: "perete", desc: "Panou din lemn masiv cu prize frezate CNC, croit pe peretele camerei." },
      { id: 5, name: "Hangboard pentru escaladă", cat: "Sport și hobby", img: "hangboard", desc: "Stejar, prize frezate CNC și două mânere. Se montează deasupra ușii." },
      { id: 17, name: "Prize de escaladă din lemn", cat: "Sport și hobby", img: "prize", desc: "Frezate CNC și șlefuite de mână. În 3D vezi șapte forme pline, de la os și semilună la triunghi, ou și val." },
      { id: 4, name: "Inele din lemn", cat: "Personalizate", img: "inele", desc: "Strunjite din stejar, nuc sau cireș, pe mărimea ta." },
      { id: 3, name: "Noptieră cu lamele", cat: "Mobilier", img: "stand", desc: "Sertar și panou cu lamele, făcută pe dimensiunile camerei tale." },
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
