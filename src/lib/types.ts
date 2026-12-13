/** Shared domain types for the de.lemn site. */

export type Category = "Crăciun" | "Mobilier" | "Decor" | "Bucătărie" | "Personalizate" | "Sport și hobby";

/** Key of a photo in /public/img (and of a 3D model in /public/models, when one exists). */
export type ImageKey =
  | "iesle" | "masa" | "stand" | "inele" | "hangboard" | "dotart" | "board" | "platter"
  | "plaque" | "box" | "box2" | "clock" | "coasters" | "keys" | "engrave" | "workshop"
  // real photos from the workshop
  | "banca" | "turn" | "calut" | "perete" | "prize" | "masa2" | "hangboard2" | "hangboard3" | "cnc" | "cam"
  | "banca-real" | "perete-real" | "prize-real" | "calut-real";

export interface Product {
  id: number;
  name: string;
  cat: Category;
  /** An ImageKey from the library, a Supabase Storage URL, or a data: URL. */
  img: ImageKey | string;
  /** Optional URL of an uploaded .glb 3D model in storage. */
  modelUrl?: string | null;
  priceLabel?: string | null;
  desc: string;
}

export type OrderStatus = "nou" | "discutat" | "în lucru" | "gata";

export interface OrderRequest {
  id: string; // e.g. "DL-1003"
  date: string; // local YYYY-MM-DD
  name: string;
  contact: string;
  type: string;
  quantity: number;
  size: string;
  msg: string;
  imgs: string[]; // downscaled data: URLs of reference photos
  status: OrderStatus;
}

export interface StoreState {
  next: number; // next order number
  products: Product[];
  requests: OrderRequest[];
}
