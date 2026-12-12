/**
 * TEMPORARY order repository, until Person 1 delivers the PostgreSQL / Prisma one.
 *
 * Keeps orders in the server's memory: they disappear when the server restarts and are not
 * shared between server instances. Good for development and demos only.
 * Replace it in ./services.ts with the real implementation (same OrderRepository interface).
 */
import type { NewOrder, OrderRepository, SavedOrder } from "./types";

const globalStore = globalThis as unknown as { __delemnOrders?: Map<string, SavedOrder> };
const orders = (globalStore.__delemnOrders ??= new Map<string, SavedOrder>());

export const memoryOrderRepository: OrderRepository = {
  async create(order: NewOrder): Promise<SavedOrder> {
    if (orders.has(order.code)) throw new Error(`Order code already exists: ${order.code}`);
    const saved: SavedOrder = { ...order, status: "nou", createdAt: new Date().toISOString() };
    orders.set(order.code, saved);
    return saved;
  },
};

/** For tests and debugging. */
export const _memoryOrders = orders;
