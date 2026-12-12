import { createHmac } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import { httpOrderRepository, OrdersApiError, readOrdersApiConfig, signOrdersJwt, toOrderStatus } from "@/server/orders/httpRepository";
import type { NewOrder } from "@/server/orders/types";

const order: NewOrder = {
  code: "DL-7K3M9Q",
  name: "Ana",
  contact: "ana@exemplu.ro",
  productType: "Iesle din lemn",
  size: "60 cm",
  message: "Pentru Crăciun",
  referenceImages: ["2026-12-12/DL-7K3M9Q/1-abc.jpg"],
};

const cfg = { baseUrl: "https://api.test", jwtSecret: "secret-key" };
const env = (vars: Record<string, string>) => vars as unknown as NodeJS.ProcessEnv;

function fakeFetch(status: number, body: unknown) {
  return vi.fn(async () => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } }));
}

const callOf = (f: ReturnType<typeof vi.fn>) => f.mock.calls[0] as unknown as [string, RequestInit];

describe("httpOrderRepository", () => {
  it("POSTs the order with the keys of OrderRequest (src/lib/types.ts)", async () => {
    const f = fakeFetch(201, { id: "DL-7K3M9Q", date: "2026-12-12", type: "Iesle din lemn", status: "nou" });
    await httpOrderRepository(cfg, f).create(order);

    const [url, init] = callOf(f);
    expect(url).toBe("https://api.test/orders");
    expect(init.method).toBe("POST");
    expect(JSON.parse(init.body as string)).toEqual({
      id: "DL-7K3M9Q",
      name: "Ana",
      contact: "ana@exemplu.ro",
      type: "Iesle din lemn",
      size: "60 cm",
      msg: "Pentru Crăciun",
      imgs: ["2026-12-12/DL-7K3M9Q/1-abc.jpg"],
    });
  });

  it("sends a Bearer JWT when the secret is set, and none otherwise", async () => {
    const withKey = fakeFetch(201, {});
    await httpOrderRepository(cfg, withKey).create(order);
    expect((callOf(withKey)[1].headers as Record<string, string>).Authorization).toMatch(/^Bearer [\w-]+\.[\w-]+\.[\w-]+$/);

    const without = fakeFetch(201, {});
    await httpOrderRepository({ baseUrl: "https://api.test" }, without).create(order);
    expect((callOf(without)[1].headers as Record<string, string>).Authorization).toBeUndefined();
  });

  it("uses the id and status Go returns", async () => {
    const saved = await httpOrderRepository(cfg, fakeFetch(201, { id: "DL-1001", date: "2026-12-12", status: "discutat" })).create(order);
    expect(saved.code).toBe("DL-1001");
    expect(saved.status).toBe("discutat");
    expect(Number.isNaN(Date.parse(saved.createdAt))).toBe(false);
  });

  it("keeps its own code when Go returns no id", async () => {
    const saved = await httpOrderRepository(cfg, fakeFetch(201, {})).create(order);
    expect(saved.code).toBe(order.code);
    expect(saved.status).toBe("nou");
  });

  it("throws with the API's error message", async () => {
    const err = await httpOrderRepository(cfg, fakeFetch(400, { error: "date invalide" }))
      .create(order)
      .catch((e: unknown) => e);
    expect(err).toBeInstanceOf(OrdersApiError);
    expect((err as OrdersApiError).status).toBe(400);
    expect((err as OrdersApiError).message).toContain("date invalide");
  });

  it("throws when the response is not JSON", async () => {
    const f = vi.fn(async () => new Response("Bad Gateway", { status: 502 }));
    await expect(httpOrderRepository(cfg, f).create(order)).rejects.toThrow("HTTP 502");
  });

  it("throws when the API cannot be reached", async () => {
    const f = vi.fn(async () => {
      throw new TypeError("fetch failed");
    });
    await expect(httpOrderRepository(cfg, f).create(order)).rejects.toThrow("fetch failed");
  });
});

describe("signOrdersJwt", () => {
  it("signs HS256 with the agreed claims and a 60 s expiry", () => {
    const token = signOrdersJwt("secret-key", 1_000);
    const [h, p, s] = token.split(".");
    expect(JSON.parse(Buffer.from(h, "base64url").toString())).toEqual({ alg: "HS256", typ: "JWT" });
    expect(JSON.parse(Buffer.from(p, "base64url").toString())).toEqual({
      iss: "delemn-nextjs",
      aud: "delemn-go-api",
      sub: "order-form",
      role: "orders",
      iat: 1_000,
      exp: 1_060,
    });
    expect(s).toBe(createHmac("sha256", "secret-key").update(`${h}.${p}`).digest("base64url"));
  });
});

describe("toOrderStatus", () => {
  it("accepts the site's values and plain-ASCII spellings", () => {
    expect(toOrderStatus("discutat")).toBe("discutat");
    expect(toOrderStatus("în lucru")).toBe("în lucru");
    expect(toOrderStatus("in_progress")).toBe("în lucru");
    expect(toOrderStatus("READY")).toBe("gata");
  });
  it("falls back to 'nou' for unknown values", () => {
    expect(toOrderStatus("ceva")).toBe("nou");
    expect(toOrderStatus(undefined)).toBe("nou");
  });
});

describe("readOrdersApiConfig", () => {
  it("needs GO_API_URL, drops a trailing slash, and reads the JWT secret if set", () => {
    expect(readOrdersApiConfig(env({}))).toBeNull();
    expect(readOrdersApiConfig(env({ GO_API_URL: "http://localhost:8080/" }))).toEqual({ baseUrl: "http://localhost:8080", jwtSecret: undefined });
    expect(readOrdersApiConfig(env({ GO_API_URL: "http://localhost:8080", INTERNAL_JWT_SECRET: "s" }))).toEqual({
      baseUrl: "http://localhost:8080",
      jwtSecret: "s",
    });
  });
});
