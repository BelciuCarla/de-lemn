import "server-only";
import { seedState } from "@/lib/catalog";
import type { Category, OrderRequest, OrderStatus, Product } from "@/lib/types";
import { getSupabaseAdminClient } from "@/server/storage/productAssets";

export type ProductInput = {
  id?: number;
  name: string;
  cat: Category;
  img: string;
  modelUrl?: string | null;
  desc: string;
};

// Temporary server-side in-memory store until Persoana 1 connects Prisma + PostgreSQL.
const globalForAdminStore = globalThis as typeof globalThis & {
  __delemnAdminState?: ReturnType<typeof seedState>;
};

function getState() {
  if (!globalForAdminStore.__delemnAdminState) {
    globalForAdminStore.__delemnAdminState = seedState();
  }
  return globalForAdminStore.__delemnAdminState;
}

/**
 * Resolves a stored order reference image path into a browser-usable URL.
 * Note: Once feat/order-form is merged, this can delegate directly to
 * `getReferenceImageUrl()` from `@/server/storage/referenceImages`.
 */
async function resolveOrderImageUrl(path: string): Promise<string | null> {
  if (!path) return null;
  if (path.startsWith("data:image/") || path.startsWith("https://") || path.startsWith("http://")) {
    return path;
  }

  const supabase = getSupabaseAdminClient();
  if (!supabase) return null;

  const bucket = process.env.SUPABASE_ORDER_IMAGES_BUCKET?.trim() || "order-references";
  const { data, error } = await supabase.storage.from(bucket).createSignedUrl(path, 3600);
  if (error || !data?.signedUrl) return null;
  return data.signedUrl;
}

// TODO(Persoana 1): Replace these repository functions with Prisma queries.

export async function listProducts(): Promise<Product[]> {
  return [...getState().products];
}

export async function saveProduct(input: ProductInput): Promise<Product> {
  const state = getState();
  if (input.id) {
    const idx = state.products.findIndex((p) => p.id === input.id);
    if (idx === -1) {
      throw new Error("Produsul nu a fost găsit.");
    }
    const updated: Product = {
      ...state.products[idx],
      name: input.name,
      cat: input.cat,
      img: input.img,
      modelUrl: input.modelUrl ?? null,
      desc: input.desc,
    };
    state.products[idx] = updated;
    return updated;
  }

  const nextId = Math.max(0, ...state.products.map((p) => p.id)) + 1;
  const created: Product = {
    id: nextId,
    name: input.name,
    cat: input.cat,
    img: input.img,
    modelUrl: input.modelUrl ?? null,
    desc: input.desc,
  };
  state.products.push(created);
  return created;
}

export async function deleteProduct(id: number): Promise<boolean> {
  const state = getState();
  const before = state.products.length;
  state.products = state.products.filter((p) => p.id !== id);
  return state.products.length < before;
}

export async function listOrders(): Promise<OrderRequest[]> {
  const requests = getState().requests;
  return Promise.all(
    requests.map(async (order) => {
      const resolvedImgs = await Promise.all(order.imgs.map(resolveOrderImageUrl));
      return {
        ...order,
        imgs: resolvedImgs.filter((u): u is string => Boolean(u)),
      };
    }),
  );
}

export async function updateOrderStatus(id: string, status: OrderStatus): Promise<OrderRequest | null> {
  const state = getState();
  const idx = state.requests.findIndex((r) => r.id === id);
  if (idx === -1) return null;
  const updated: OrderRequest = { ...state.requests[idx], status };
  state.requests[idx] = updated;
  return updated;
}

export async function deleteOrder(id: string): Promise<boolean> {
  const state = getState();
  const before = state.requests.length;
  state.requests = state.requests.filter((r) => r.id !== id);
  return state.requests.length < before;
}
