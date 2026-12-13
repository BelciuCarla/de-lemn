"use client";

/**
 * Demo data store.
 *
 * The prototype has no backend yet, so orders and products are kept in the visitor's
 * browser (localStorage). Components read it with `useStore()` and change it only through
 * the actions below. When a real database is added, replace this file's internals with
 * API / server-action calls and keep the same function names, so components don't change.
 */
import { useSyncExternalStore } from "react";
import { seedState } from "./catalog";
import type { OrderRequest, OrderStatus, Product, StoreState } from "./types";
import { todayLocal } from "./validation";

// v5: new description for the climbing holds (v4: real workshop photos, new products and descriptions). A new key
// makes browsers that still hold the old demo catalog start from the new one (demo data only, nothing real is lost).
const KEY = "delemn-demo-v5";

let state: StoreState | null = null;
const listeners = new Set<() => void>();
const SERVER_STATE = seedState();

function load(): StoreState {
  if (state) return state;
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = raw ? (JSON.parse(raw) as StoreState) : null;
    state = parsed && Array.isArray(parsed.products) && Array.isArray(parsed.requests) ? parsed : seedState();
  } catch {
    state = seedState();
  }
  return state;
}

function commit(next: StoreState): boolean {
  state = next;
  let saved = true;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    saved = false; // storage full or blocked: keep working in memory
  }
  listeners.forEach((l) => l());
  return saved;
}

export function useStore(): StoreState {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    load,
    () => SERVER_STATE,
  );
}

export const getState = load;

/* ---------- orders ---------- */

export function addRequest(data: Omit<OrderRequest, "id" | "date" | "status">): OrderRequest {
  const s = load();
  const req: OrderRequest = { ...data, id: `DL-${s.next}`, date: todayLocal(), status: "nou" };
  commit({ ...s, next: s.next + 1, requests: [req, ...s.requests] });
  return req;
}

/**
 * TEMPORARY bridge (remove when the admin panel and tracking read from the database):
 * an order confirmed by the server is also copied into this browser's demo store, so it still
 * shows up in /admin and in "Unde e comanda mea?" on this device.
 */
export function addConfirmedOrderToDemo(order: Pick<OrderRequest, "id" | "date" | "name" | "contact" | "type" | "size" | "msg" | "imgs">) {
  const s = load();
  if (s.requests.some((r) => r.id === order.id)) return;
  commit({ ...s, requests: [{ ...order, status: "nou" }, ...s.requests] });
}

export function findRequest(code: string): OrderRequest | undefined {
  return load().requests.find((r) => r.id === code.trim().toUpperCase());
}

export function setRequestStatus(id: string, status: OrderStatus) {
  const s = load();
  commit({ ...s, requests: s.requests.map((r) => (r.id === id ? { ...r, status } : r)) });
}

/** Deletes a request and returns a function that undoes it. */
export function deleteRequest(id: string): () => void {
  const s = load();
  const i = s.requests.findIndex((r) => r.id === id);
  if (i < 0) return () => {};
  const removed = s.requests[i];
  commit({ ...s, requests: s.requests.filter((r) => r.id !== id) });
  return () => {
    const cur = load();
    const requests = [...cur.requests];
    requests.splice(i, 0, removed);
    commit({ ...cur, requests });
  };
}

/* ---------- products ---------- */

export function saveProduct(p: Omit<Product, "id"> & { id?: number }) {
  const s = load();
  if (p.id) {
    commit({ ...s, products: s.products.map((x) => (x.id === p.id ? { ...x, ...p, id: x.id } : x)) });
  } else {
    const id = Math.max(0, ...s.products.map((x) => x.id)) + 1;
    commit({ ...s, products: [...s.products, { ...p, id }] });
  }
}

/** Deletes a product and returns a function that undoes it. */
export function deleteProduct(id: number): () => void {
  const s = load();
  const i = s.products.findIndex((p) => p.id === id);
  if (i < 0) return () => {};
  const removed = s.products[i];
  commit({ ...s, products: s.products.filter((p) => p.id !== id) });
  return () => {
    const cur = load();
    const products = [...cur.products];
    products.splice(i, 0, removed);
    commit({ ...cur, products });
  };
}

/** Restores the demo data and returns a function that undoes the reset. */
export function resetDemo(): () => void {
  const old = structuredClone(load());
  commit(seedState());
  return () => commit(old);
}
