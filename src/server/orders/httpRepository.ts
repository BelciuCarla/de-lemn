/**
 * OrderRepository backed by Person 1's Go + PostgreSQL API: `POST /orders`.
 *
 * Division of work agreed with the team:
 * - Next.js (this code) validates the fields and photos, uploads the photos to the private
 *   Supabase bucket, generates the random code and sends the email to Markus.
 * - Go validates again with the same rules, saves the order and returns it.
 *
 * Every call carries a shared secret header, so Go accepts new orders only from this server
 * (the spam trap and the photo checks live here and must not be skipped).
 * The key is secret: this file is only imported from ./services.ts, which is server-only.
 */
import type { OrderStatus } from "@/lib/types";
import type { NewOrder, OrderRepository, SavedOrder } from "./types";

export interface OrdersApiConfig {
  /** Base URL of the Go API, without a trailing slash, e.g. "https://api.delemn.ro". */
  baseUrl: string;
  /** Shared secret sent in the X-Internal-Key header. */
  internalKey: string;
  /** Milliseconds before giving up. */
  timeoutMs?: number;
}

export function readOrdersApiConfig(env: NodeJS.ProcessEnv = process.env): OrdersApiConfig | null {
  const baseUrl = env.ORDERS_API_URL?.trim().replace(/\/+$/, "");
  const internalKey = env.ORDERS_API_INTERNAL_KEY?.trim();
  if (!baseUrl || !internalKey) return null;
  return { baseUrl, internalKey };
}

/** The API uses the same status values as the site; plain-ASCII spellings are accepted too. */
const STATUS: Record<string, OrderStatus> = {
  nou: "nou",
  new: "nou",
  discutat: "discutat",
  discussed: "discutat",
  "în lucru": "în lucru",
  "in lucru": "în lucru",
  in_progress: "în lucru",
  gata: "gata",
  ready: "gata",
};

export function toOrderStatus(value: unknown): OrderStatus {
  return (typeof value === "string" && STATUS[value.trim().toLowerCase()]) || "nou";
}

/** Error body agreed with the team: { "error": "mesaj", "fields"?: { "contact": "mesaj" } }. */
export class OrdersApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly fields?: Record<string, string>,
  ) {
    super(message);
    this.name = "OrdersApiError";
  }
}

export function httpOrderRepository(cfg: OrdersApiConfig, fetchImpl: typeof fetch = fetch): OrderRepository {
  return {
    async create(order: NewOrder): Promise<SavedOrder> {
      const res = await fetchImpl(`${cfg.baseUrl}/orders`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json", "X-Internal-Key": cfg.internalKey },
        body: JSON.stringify({
          code: order.code,
          name: order.name,
          contact: order.contact,
          productType: order.productType,
          size: order.size,
          message: order.message,
          referenceImages: order.referenceImages,
        }),
        signal: AbortSignal.timeout(cfg.timeoutMs ?? 10_000),
        cache: "no-store",
      });

      const body = (await res.json().catch(() => null)) as Record<string, unknown> | null;
      if (!res.ok) {
        const msg = typeof body?.error === "string" ? body.error : `HTTP ${res.status}`;
        const fields = body?.fields && typeof body.fields === "object" ? (body.fields as Record<string, string>) : undefined;
        throw new OrdersApiError(res.status, `Orders API rejected the order: ${msg}`, fields);
      }

      // Go may return the whole order or only what it added; what we sent fills the rest.
      const createdAt = typeof body?.createdAt === "string" ? body.createdAt : new Date().toISOString();
      const code = typeof body?.code === "string" ? body.code : order.code;
      return { ...order, code, status: toOrderStatus(body?.status), createdAt };
    },
  };
}
