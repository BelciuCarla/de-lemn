"use client";

import { useState } from "react";
import { CATEGORIES, IMAGE_LIBRARY, imageSrc, isLibraryImage } from "@/lib/catalog";
import { downscaleImage } from "@/lib/image";
import { deleteProduct, saveProduct, useStore } from "@/lib/store";
import type { Category, ImageKey, Product } from "@/lib/types";

type Draft = Omit<Product, "id"> & { id: number }; // id 0 = new product

function ProductForm({ draft, onDone, toast }: { draft: Draft; onDone: () => void; toast: (t: string) => void }) {
  const [d, setD] = useState(draft);
  const [upload, setUpload] = useState<string | null>(isLibraryImage(draft.img) ? null : draft.img);
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((x) => ({ ...x, [k]: v }));

  return (
    <form
      className="edit"
      onSubmit={(e) => {
        e.preventDefault();
        if (!d.name.trim()) return;
        saveProduct({ ...d, name: d.name.trim(), desc: d.desc.trim(), img: upload ?? d.img, id: d.id || undefined });
        toast("Produs salvat");
        onDone();
      }}
    >
      <h3>{d.id ? "Editează produsul" : "Produs nou"}</h3>
      <div className="g2">
        <div>
          <label htmlFor="p-name">Nume</label>
          <input id="p-name" autoFocus required value={d.name} onChange={(e) => set("name", e.target.value)} />
        </div>
        <div>
          <label htmlFor="p-cat">Categorie</label>
          <select id="p-cat" value={d.cat} onChange={(e) => set("cat", e.target.value as Category)}>
            {CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </div>
      </div>
      <div style={{ marginTop: 12 }}>
        <label htmlFor="p-desc">Descriere</label>
        <textarea id="p-desc" rows={2} value={d.desc} onChange={(e) => set("desc", e.target.value)} />
      </div>
      <div className="pimg">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={imageSrc(upload ?? d.img)} alt="Poza produsului" />
        <div style={{ flex: 1, minWidth: 200 }}>
          <label htmlFor="p-lib">Poză din bibliotecă</label>
          <select
            id="p-lib"
            value={isLibraryImage(d.img) && !upload ? d.img : ""}
            onChange={(e) => {
              setUpload(null);
              set("img", e.target.value as ImageKey);
            }}
          >
            {upload && <option value="">(poză încărcată)</option>}
            {Object.entries(IMAGE_LIBRARY).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
          <label htmlFor="p-file" style={{ marginTop: 10 }}>
            sau încarcă o poză
          </label>
          <input
            type="file"
            id="p-file"
            accept="image/*"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              try {
                setUpload(await downscaleImage(f, 800));
              } catch {
                toast("Nu am putut citi poza");
              }
            }}
          />
        </div>
      </div>
      <div className="row" style={{ marginTop: 16 }}>
        <button className="btn fill" type="submit">
          Salvează
        </button>
        <button className="btn" type="button" onClick={onDone}>
          Renunță
        </button>
      </div>
    </form>
  );
}

export function ProductsManager({ toast }: { toast: (text: string, undo?: () => void) => void }) {
  const { products } = useStore();
  const [editing, setEditing] = useState<Draft | null>(null);

  return (
    <div>
      <button type="button" className="btn fill" style={{ marginBottom: 16 }} onClick={() => setEditing({ id: 0, name: "", cat: CATEGORIES[0], img: "board", desc: "" })}>
        + Adaugă produs
      </button>
      {editing && <ProductForm key={editing.id} draft={editing} onDone={() => setEditing(null)} toast={toast} />}
      {products.map((p) => (
        <div className="prow" key={p.id}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={imageSrc(p.img)} alt="" />
          <div>
            <b>{p.name}</b>
            <div style={{ fontSize: 13, color: "var(--soft)" }}>{p.cat}</div>
          </div>
          <div className="b">
            <button type="button" onClick={() => setEditing({ ...p })}>
              Editează
            </button>
            <button type="button" onClick={() => toast(`„${p.name}” a fost șters`, deleteProduct(p.id))}>
              Șterge
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
