"use client";
import { useSyncExternalStore } from "react";
import { seedState } from "./catalog";
import type { OrderRequest, Product, StoreState } from "./types";

const empty: StoreState = { next: 0, products: [], requests: [] };
let state = empty;
let loading = false;
const listeners = new Set<() => void>();

function loadProducts() {
  if (loading) return;
  loading = true;
  fetch("/api/products", { cache: "no-store" })
    .then(async (res) => {
      if (!res.ok) throw new Error("Catalog indisponibil.");
      const data = await res.json() as { products: Product[] };
      state = { ...state, products: data.products };
      listeners.forEach((listener) => listener());
    })
    .catch(() => {
      loading = false;
      // No database (e.g. local work without DATABASE_URL) or a failed request: show the standard
      // catalog instead of an empty one, so the catalog and the product pages still work.
      if (!state.products.length) {
        state = { ...state, products: seedState().products };
        listeners.forEach((listener) => listener());
      }
    });
}

export function useStore(): StoreState {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      loadProducts();
      return () => { listeners.delete(listener); };
    },
    () => state,
    () => empty,
  );
}

export type TrackingOrder = Pick<OrderRequest, "id" | "date" | "type" | "status">;

export async function addRequest(data: Omit<OrderRequest, "id" | "date" | "status">): Promise<TrackingOrder> {
  const res = await fetch("/api/orders", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
  const result = await res.json() as { order?: TrackingOrder; error?: string };
  if (!res.ok || !result.order) throw new Error(result.error || "Nu am putut trimite cererea.");
  return result.order;
}

export async function findRequest(code: string): Promise<TrackingOrder | null> {
  const res = await fetch(`/api/orders/${encodeURIComponent(code.trim().toUpperCase())}`, { cache: "no-store" });
  if (res.status === 404) return null;
  const result = await res.json() as { order?: TrackingOrder; error?: string };
  if (!res.ok || !result.order) throw new Error(result.error || "Nu am putut verifica cererea.");
  return result.order;
}
