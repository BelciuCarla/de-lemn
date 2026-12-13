"use client";

import Link from "next/link";
import { signOut } from "next-auth/react";
import { useState } from "react";
import { Toast, useToast } from "@/components/ui/Toast";
import type { OrderRequest, Product } from "@/lib/types";
import { ProductsManager } from "./ProductsManager";
import { RequestsList } from "./RequestsList";

type AdminPanelProps = {
  initialProducts: Product[];
  initialRequests: OrderRequest[];
  adminEmail: string;
};

export function AdminPanel({ initialProducts, initialRequests, adminEmail }: AdminPanelProps) {
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [requests, setRequests] = useState<OrderRequest[]>(initialRequests);
  const [tab, setTab] = useState<"requests" | "products">("requests");
  const toast = useToast();
  const count = (s: string) => requests.filter((r) => r.status === s).length;

  const stats = [
    ["Cereri noi", count("nou")],
    ["În discuție", count("discutat")],
    ["În lucru", count("în lucru")],
    ["Produse în catalog", products.length],
  ] as const;

  return (
    <main className="band">
      <div className="wrap">
        <div className="row" style={{ marginTop: 0, justifyContent: "space-between", alignItems: "center" }}>
          <Link className="btn" href="/">
            ← Înapoi la site
          </Link>
          <button
            type="button"
            className="btn"
            onClick={() => signOut({ callbackUrl: "/admin/login" })}
          >
            Deconectare
          </button>
        </div>

        <h1 style={{ marginTop: 24 }}>Panoul atelierului</h1>
        <p className="lead">Aici Markus vede cererile, le schimbă stadiul și își administrează produsele.</p>

        <div className="stats">
          {stats.map(([label, n]) => (
            <div key={label}>
              <b>{n}</b>
              {label}
            </div>
          ))}
        </div>

        <div className="tabs" role="group" aria-label="Secțiuni">
          <button type="button" aria-pressed={tab === "requests"} onClick={() => setTab("requests")}>
            Cereri
          </button>
          <button type="button" aria-pressed={tab === "products"} onClick={() => setTab("products")}>
            Produse
          </button>
        </div>

        {tab === "requests" ? (
          <RequestsList requests={requests} setRequests={setRequests} toast={toast.show} />
        ) : (
          <ProductsManager products={products} setProducts={setProducts} toast={toast.show} />
        )}

        <p className="note">Conectat ca {adminEmail}.</p>
      </div>
      <Toast {...toast.props} />
    </main>
  );
}
