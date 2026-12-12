"use client";

import Link from "next/link";
import { useState } from "react";
import { Toast, useToast } from "@/components/ui/Toast";
import { resetDemo, useStore } from "@/lib/store";
import { ProductsManager } from "./ProductsManager";
import { RequestsList } from "./RequestsList";

export function AdminPanel() {
  const { requests, products } = useStore();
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
        <Link className="btn" href="/">
          ← Înapoi la site
        </Link>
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

        {tab === "requests" ? <RequestsList toast={toast.show} /> : <ProductsManager toast={toast.show} />}

        <p className="note">
          Prototip: datele stau în acest browser. În varianta reală, panoul are login și o bază de date.{" "}
          <button type="button" style={{ minHeight: 32, padding: "4px 12px", fontSize: 13 }} onClick={() => toast.show("Date demo resetate", resetDemo())}>
            Resetează datele demo
          </button>
        </p>
      </div>
      <Toast {...toast.props} />
    </main>
  );
}
