import { describe, expect, it, vi } from "vitest";
import { httpOrderRepository, OrdersApiError, readOrdersApiConfig, toOrderStatus } from "@/server/orders/httpRepository";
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

const cfg = { baseUrl: "https://api.test", internalKey: "secret-key" };

function fakeFetch(status: number, body: unknown) {
  return vi.fn(async () => new Response(body === undefined ? null : JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } }));
}

describe("httpOrderRepository", () => {
  it("POSTs the order as JSON with the internal key", async () => {
    const f = fakeFetch(201, { code: "DL-7K3M9Q", status: "nou", createdAt: "2026-12-12T10:00:00Z" });
    await httpOrderRepository(cfg, f).create(order);

    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.test/orders");
    expect(init.method).toBe("POST");
    expect((init.headers as Record<string, string>)["X-Internal-Key"]).toBe("secret-key");
    expect(JSON.parse(init.body as string)).toEqual(order);
  });

  it("returns the saved order, using Go's status and date", async () => {
    const saved = await httpOrderRepository(cfg, fakeFetch(201, { code: "DL-7K3M9Q", status: "nou", createdAt: "2026-12-12T10:00:00Z" })).create(order);
    expect(saved).toEqual({ ...order, status: "nou", createdAt: "2026-12-12T10:00:00Z" });
  });

  it("fills in what Go did not return", async () => {
    const saved = await httpOrderRepository(cfg, fakeFetch(201, {})).create(order);
    expect(saved.code).toBe(order.code);
    expect(saved.status).toBe("nou");
    expect(Number.isNaN(Date.parse(saved.createdAt))).toBe(false);
  });

  it("throws with the API's error message and field errors", async () => {
    const f = fakeFetch(400, { error: "date invalide", fields: { contact: "Email invalid" } });
    const err = await httpOrderRepository(cfg, f).create(order).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(OrdersApiError);
    expect((err as OrdersApiError).status).toBe(400);
    expect((err as OrdersApiError).message).toContain("date invalide");
    expect((err as OrdersApiError).fields).toEqual({ contact: "Email invalid" });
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
  it("needs both the URL and the key, and drops a trailing slash", () => {
    expect(readOrdersApiConfig({ ORDERS_API_URL: "https://api.test/" } as unknown as NodeJS.ProcessEnv)).toBeNull();
    expect(readOrdersApiConfig({ ORDERS_API_URL: "https://api.test/", ORDERS_API_INTERNAL_KEY: "k" } as unknown as NodeJS.ProcessEnv)).toEqual({
      baseUrl: "https://api.test",
      internalKey: "k",
    });
  });
});
