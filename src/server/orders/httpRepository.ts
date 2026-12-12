/**
 * OrderRepository backed by Person 1's Go + PostgreSQL API: `POST /orders`.
 *
 * Division of work agreed with the team (Next.js = frontend + BFF, Go = backend):
 * - Next.js (this code) checks the spam trap, validates the fields and photos, uploads the photos
 *   to the private Supabase bucket, proposes a random code and sends the email to Markus.
 * - Go validates again with the same rules, saves the order and returns it.
 *
 * JSON keys follow OrderRequest in src/lib/types.ts (id, name, contact, type, size, msg, imgs).
 *
 * When INTERNAL_JWT_SECRET is set, every call carries a short-lived HS256 JWT (role "orders"),
 * signed with the same secret Person 2 uses for admin calls, so Go can accept new orders only
 * from this server. The secret must stay on the server: this file is only imported from
 * ./services.ts, which is server-only.
 */
import { createHmac } from "node:crypto";
import type { OrderStatus } from "@/lib/types";
import type { NewOrder, OrderRepository, SavedOrder } from "./types";

export interface OrdersApiConfig {
  /** Base URL of the Go API, without a trailing slash, e.g. "http://localhost:8080". */
  baseUrl: string;
  /** INTERNAL_JWT_SECRET, shared with Go. Optional until Go checks it on POST /orders. */
  jwtSecret?: string;
  /** Milliseconds before giving up. */
  timeoutMs?: number;
}

export function readOrdersApiConfig(env: NodeJS.ProcessEnv = process.env): OrdersApiConfig | null {
  const baseUrl = env.GO_API_URL?.trim().replace(/\/+$/, "");
  if (!baseUrl) return null;
  const jwtSecret = env.INTERNAL_JWT_SECRET?.trim() || undefined;
  return { baseUrl, jwtSecret };
}

const b64url = (data: string | Buffer) => Buffer.from(data).toString("base64url");

/** HS256 JWT with the claims agreed with Person 2 (iss, aud, short expiry); role "orders". */
export function signOrdersJwt(secret: string, now = Math.floor(Date.now() / 1000)): string {
  const header = b64url(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const payload = b64url(
    JSON.stringify({ iss: "delemn-nextjs", aud: "delemn-go-api", sub: "order-form", role: "orders", iat: now, exp: now + 60 }),
  );
  const signature = b64url(createHmac("sha256", secret).update(`${header}.${payload}`).digest());
  return `${header}.${payload}.${signature}`;
}

/** The API uses the site's status values; plain-ASCII spellings are accepted too. */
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

/** Error body agreed with the team: { "error": "Mesaj descriptiv" }. */
export class OrdersApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "OrdersApiError";
  }
}

export function httpOrderRepository(cfg: OrdersApiConfig, fetchImpl: typeof fetch = fetch): OrderRepository {
  return {
    async create(order: NewOrder): Promise<SavedOrder> {
      const headers: Record<string, string> = { "Content-Type": "application/json", Accept: "application/json" };
      if (cfg.jwtSecret) headers.Authorization = `Bearer ${signOrdersJwt(cfg.jwtSecret)}`;

      const res = await fetchImpl(`${cfg.baseUrl}/orders`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          id: order.code,
          name: order.name,
          contact: order.contact,
          type: order.productType,
          size: order.size,
          msg: order.message,
          imgs: order.referenceImages,
        }),
        signal: AbortSignal.timeout(cfg.timeoutMs ?? 10_000),
        cache: "no-store",
      });

      const body = (await res.json().catch(() => null)) as Record<string, unknown> | null;
      if (!res.ok) {
        const msg = typeof body?.error === "string" ? body.error : `HTTP ${res.status}`;
        throw new OrdersApiError(res.status, `Orders API rejected the order: ${msg}`);
      }

      // Go returns at least { id, date, type, status }; if it chose its own id, that one wins.
      const code = typeof body?.id === "string" && body.id ? body.id : order.code;
      return { ...order, code, status: toOrderStatus(body?.status), createdAt: new Date().toISOString() };
    },
  };
}
