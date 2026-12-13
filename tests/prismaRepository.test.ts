import { describe, expect, it, vi } from "vitest";
import { prismaOrderRepository, romanianDate, toOrderStatus, type OrderCreateData, type PrismaOrderClient } from "@/server/orders/prismaRepository";
import type { NewOrder } from "@/server/orders/types";

const order: NewOrder = {
  code: "DL-7K3M9Q",
  name: "Ana",
  contact: "ana@exemplu.ro",
  productType: "Iesle din lemn",
  quantity: 1,
  size: "60 cm",
  message: "Pentru Crăciun",
  referenceImages: ["2026-12-12/DL-7K3M9Q/1-abc.jpg"],
};

// 23:30 UTC on 11 December is already 12 December in Romania.
const lateEvening = () => new Date("2026-12-11T23:30:00Z");

function fakeDb(result: Partial<{ status: unknown; createdAt: Date | null }> = {}) {
  const create = vi.fn(async ({ data }: { data: OrderCreateData }) => ({ id: data.id, status: "nou", createdAt: new Date("2026-12-11T23:30:01Z"), ...result }));
  return { db: { order: { create } } satisfies PrismaOrderClient, create };
}

describe("prismaOrderRepository", () => {
  it("writes the columns named like OrderRequest in src/lib/types.ts", async () => {
    const { db, create } = fakeDb();
    await prismaOrderRepository(db, lateEvening).create(order);
    expect(create).toHaveBeenCalledWith({
      data: {
        id: "DL-7K3M9Q",
        date: "2026-12-12",
        name: "Ana",
        contact: "ana@exemplu.ro",
        type: "Iesle din lemn",
        quantity: 1,
        size: "60 cm",
        msg: "Pentru Crăciun",
        imgs: ["2026-12-12/DL-7K3M9Q/1-abc.jpg"],
      },
    });
  });

  it("returns the saved order with the database's status and time", async () => {
    const { db } = fakeDb({ status: "discutat" });
    const saved = await prismaOrderRepository(db, lateEvening).create(order);
    expect(saved).toEqual({ ...order, status: "discutat", createdAt: "2026-12-11T23:30:01.000Z" });
  });

  it("falls back to its own time when the database returns none", async () => {
    const { db } = fakeDb({ createdAt: null });
    const saved = await prismaOrderRepository(db, lateEvening).create(order);
    expect(saved.createdAt).toBe("2026-12-11T23:30:00.000Z");
  });

  it("throws when the database refuses the order", async () => {
    const db: PrismaOrderClient = { order: { create: vi.fn(async () => Promise.reject(new Error("Unique constraint failed on id"))) } };
    await expect(prismaOrderRepository(db).create(order)).rejects.toThrow("Unique constraint");
  });
});

describe("romanianDate", () => {
  it("uses Romanian time, not UTC", () => {
    expect(romanianDate(new Date("2026-12-11T23:30:00Z"))).toBe("2026-12-12");
    expect(romanianDate(new Date("2026-07-01T20:59:00Z"))).toBe("2026-07-01");
  });
});

describe("toOrderStatus", () => {
  it("accepts the site's values and enum-style spellings", () => {
    expect(toOrderStatus("discutat")).toBe("discutat");
    expect(toOrderStatus("în lucru")).toBe("în lucru");
    expect(toOrderStatus("in_lucru")).toBe("în lucru");
    expect(toOrderStatus("GATA")).toBe("gata");
  });
  it("falls back to 'nou' for unknown values", () => {
    expect(toOrderStatus("ceva")).toBe("nou");
    expect(toOrderStatus(undefined)).toBe("nou");
  });
});
