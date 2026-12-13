import "server-only";
import { getPrisma } from "@/lib/prisma";
import type { Category, OrderRequest, OrderStatus, Product } from "@/lib/types";
import { getSupabaseAdminClient } from "@/server/storage/productAssets";
import type { Product as DbProduct, Order as DbOrder } from "@/generated/prisma/client";

export type ProductInput = Omit<Product, "id"> & { id?: number };

function productFromDb(p: DbProduct): Product {
  return { id: p.id, name: p.name, cat: p.category as Category, img: p.image, modelUrl: p.modelUrl, priceLabel: p.priceLabel, desc: p.description };
}

function orderFromDb(o: DbOrder): OrderRequest {
  return { id: o.id, date: o.date, name: o.name, contact: o.contact, type: o.type, quantity: o.quantity, size: o.size, msg: o.msg, imgs: o.imgs, status: o.status === "in_lucru" ? "în lucru" : o.status };
}

async function resolveOrderImageUrl(path: string): Promise<string | null> {
  if (!path) return null;
  if (path.startsWith("data:image/") || path.startsWith("https://") || path.startsWith("http://")) return path;
  const supabase = getSupabaseAdminClient();
  if (!supabase) return null;
  const bucket = process.env.SUPABASE_ORDER_IMAGES_BUCKET?.trim() || "order-references";
  const { data, error } = await supabase.storage.from(bucket).createSignedUrl(path, 3600);
  return error ? null : data?.signedUrl ?? null;
}

export async function listProducts(): Promise<Product[]> {
  return (await getPrisma().product.findMany({ orderBy: { id: "asc" } })).map(productFromDb);
}

export async function saveProduct(input: ProductInput): Promise<Product> {
  const { id, name, cat, img, modelUrl, priceLabel, desc } = input;
  const data = { name, category: cat, image: img, modelUrl: modelUrl ?? null, priceLabel, description: desc };
  if (id) {
    const found = await getPrisma().product.findUnique({ where: { id } });
    if (!found) throw new Error("Produsul nu a fost găsit.");
    return productFromDb(await getPrisma().product.update({ where: { id }, data }));
  }
  return productFromDb(await getPrisma().product.create({ data }));
}

export async function deleteProduct(id: number): Promise<boolean> {
  return (await getPrisma().product.deleteMany({ where: { id } })).count > 0;
}

export async function listOrders(): Promise<OrderRequest[]> {
  const orders = await getPrisma().order.findMany({ orderBy: { createdAt: "desc" } });
  return Promise.all(orders.map(async (order) => {
    const result = orderFromDb(order);
    const images = await Promise.all(result.imgs.map(resolveOrderImageUrl));
    return { ...result, imgs: images.filter((url): url is string => Boolean(url)) };
  }));
}

export async function updateOrderStatus(id: string, status: OrderStatus): Promise<OrderRequest | null> {
  const dbStatus = status === "în lucru" ? "in_lucru" : status;
  const result = await getPrisma().order.updateMany({ where: { id }, data: { status: dbStatus } });
  if (!result.count) return null;
  const order = await getPrisma().order.findUnique({ where: { id } });
  return order ? orderFromDb(order) : null;
}

export async function deleteOrder(id: string): Promise<boolean> {
  return (await getPrisma().order.deleteMany({ where: { id } })).count > 0;
}
