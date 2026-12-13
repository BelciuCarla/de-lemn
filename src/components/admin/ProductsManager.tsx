"use client";

import { useEffect, useState, type Dispatch, type SetStateAction } from "react";
import { CATEGORIES, IMAGE_LIBRARY, imageSrc, isLibraryImage } from "@/lib/catalog";
import { optimizeImageForUpload } from "@/lib/image";
import type { Category, ImageKey, Product } from "@/lib/types";

type Draft = Omit<Product, "id"> & { id: number }; // id 0 = new product

function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

async function uploadAsset(file: File, kind: "image" | "model"): Promise<string> {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("kind", kind);

  const res = await fetch("/api/admin/upload", { method: "POST", body: formData });
  const data = (await res.json()) as { url?: string; error?: string };
  if (!res.ok || !data.url) {
    throw new Error(data.error || "Încărcarea fișierului a eșuat.");
  }
  return data.url;
}

function ProductForm({
  draft,
  onSaved,
  onDone,
  toast,
}: {
  draft: Draft;
  onSaved: (product: Product, isNew: boolean) => void;
  onDone: () => void;
  toast: (t: string) => void;
}) {
  const [d, setD] = useState(draft);
  const [upload, setUpload] = useState<string | null>(isLibraryImage(draft.img) ? null : draft.img);
  const [localPreview, setLocalPreview] = useState<string | null>(null);
  const [imgStats, setImgStats] = useState<string | null>(null);
  const [imgError, setImgError] = useState<string | null>(null);
  const [modelWarning, setModelWarning] = useState<string | null>(null);
  const [uploadingImg, setUploadingImg] = useState(false);
  const [uploadingModel, setUploadingModel] = useState(false);
  const [saving, setSaving] = useState(false);
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((x) => ({ ...x, [k]: v }));

  useEffect(() => {
    return () => {
      if (localPreview) URL.revokeObjectURL(localPreview);
    };
  }, [localPreview]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!d.name.trim() || saving || uploadingImg || uploadingModel) return;

    setSaving(true);
    try {
      const payload = {
        name: d.name.trim(),
        cat: d.cat,
        desc: d.desc.trim(),
        img: upload ?? d.img,
        modelUrl: d.modelUrl || null,
        priceLabel: d.priceLabel?.trim() || null,
      };
      const isNew = !d.id;
      const endpoint = isNew ? "/api/admin/products" : `/api/admin/products/${d.id}`;
      const method = isNew ? "POST" : "PUT";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { product?: Product; error?: string };
      if (!res.ok || !data.product) {
        toast(data.error || "Nu am putut salva produsul.");
        return;
      }

      onSaved(data.product, isNew);
      toast("Produs salvat");
      onDone();
    } catch {
      toast("Eroare de rețea la salvarea produsului.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="edit" onSubmit={handleSubmit}>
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
        <label htmlFor="p-price">Preț (opțional)</label>
        <input
          id="p-price"
          placeholder="ex. 75 lei · placaj fag 8 mm / 95 lei · placaj molid 15 mm"
          value={d.priceLabel ?? ""}
          onChange={(e) => set("priceLabel", e.target.value)}
        />
      </div>
      <div style={{ marginTop: 12 }}>
        <label htmlFor="p-desc">Descriere</label>
        <textarea id="p-desc" rows={2} value={d.desc} onChange={(e) => set("desc", e.target.value)} />
      </div>
      <div className="pimg">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={localPreview ?? imageSrc(upload ?? d.img)} alt="Poza produsului" />
        <div style={{ flex: 1, minWidth: 200 }}>
          <label htmlFor="p-lib">Poză din bibliotecă</label>
          <select
            id="p-lib"
            value={isLibraryImage(d.img) && !upload ? d.img : ""}
            onChange={(e) => {
              setUpload(null);
              setLocalPreview(null);
              setImgStats(null);
              setImgError(null);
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
            sau încarcă o poză (JPG/PNG/WebP, max 5 MB)
          </label>
          <input
            type="file"
            id="p-file"
            accept="image/jpeg,image/png,image/webp"
            disabled={uploadingImg}
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              const objectUrl = URL.createObjectURL(f);
              setLocalPreview(objectUrl);
              setImgError(null);
              setUploadingImg(true);
              try {
                const optimized = await optimizeImageForUpload(f, 1400);
                const url = await uploadAsset(optimized, "image");
                setUpload(url);
                setImgStats(
                  optimized.size < f.size
                    ? `Optimizat automat: ${formatBytes(f.size)} → ${formatBytes(optimized.size)}`
                    : `Dimensiune: ${formatBytes(f.size)}`,
                );
                toast("Poza a fost încărcată");
              } catch (err) {
                const msg = err instanceof Error ? err.message : "Nu am putut încărca poza";
                setLocalPreview(null);
                setImgError(msg);
                toast(msg);
              } finally {
                setUploadingImg(false);
              }
            }}
          />
          {uploadingImg && (
            <div className="note" style={{ marginTop: 4 }}>
              Se încarcă poza...
            </div>
          )}
          {imgStats && !imgError && (
            <div className="note" style={{ marginTop: 4 }}>
              {imgStats}
            </div>
          )}
          {imgError && (
            <div className="note" style={{ marginTop: 4, color: "#f87171" }}>
              {imgError}
            </div>
          )}
          <label htmlFor="p-model" style={{ marginTop: 10 }}>
            Model 3D opțional (.glb, max 25 MB)
          </label>
          <input
            type="file"
            id="p-model"
            accept=".glb,model/gltf-binary"
            disabled={uploadingModel}
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              setUploadingModel(true);
              try {
                if (f.size > 5 * 1024 * 1024) {
                  setModelWarning(
                    `Fișierul are ${formatBytes(f.size)} (> 5 MB) — recomandăm compresie Draco înainte de upload pentru încărcare rapidă.`,
                  );
                } else {
                  setModelWarning(null);
                }
                const url = await uploadAsset(f, "model");
                set("modelUrl", url);
                toast("Modelul 3D a fost încărcat");
              } catch (err) {
                toast(err instanceof Error ? err.message : "Nu am putut încărca modelul 3D");
              } finally {
                setUploadingModel(false);
              }
            }}
          />
          {modelWarning && (
            <div className="note" style={{ marginTop: 4, color: "#b45309" }}>
              {modelWarning}
            </div>
          )}
          {d.modelUrl && (
            <div className="note" style={{ marginTop: 6 }}>
              Model 3D atașat.{" "}
              <button
                type="button"
                style={{ minHeight: 28, padding: "2px 10px", fontSize: 12 }}
                onClick={() => {
                  set("modelUrl", null);
                  setModelWarning(null);
                }}
              >
                Elimină modelul 3D
              </button>
            </div>
          )}
        </div>
      </div>
      <div className="row" style={{ marginTop: 16 }}>
        <button className="btn fill" type="submit" disabled={saving || uploadingImg || uploadingModel}>
          {saving ? "Se salvează..." : "Salvează"}
        </button>
        <button className="btn" type="button" onClick={onDone} disabled={saving}>
          Renunță
        </button>
      </div>
    </form>
  );
}

export function ProductsManager({
  products,
  setProducts,
  toast,
}: {
  products: Product[];
  setProducts: Dispatch<SetStateAction<Product[]>>;
  toast: (text: string, undo?: () => void) => void;
}) {
  const [editing, setEditing] = useState<Draft | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  async function handleDelete(p: Product) {
    setBusyId(p.id);
    setConfirmDeleteId(null);
    try {
      const res = await fetch(`/api/admin/products/${p.id}`, { method: "DELETE" });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast(data.error || "Nu am putut șterge produsul.");
        return;
      }
      setProducts((prev) => prev.filter((item) => item.id !== p.id));
      toast(`„${p.name}” a fost șters`);
    } catch {
      toast("Eroare de rețea la ștergerea produsului.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div>
      <button
        type="button"
        className="btn fill"
        style={{ marginBottom: 16 }}
        onClick={() =>
          setEditing({ id: 0, name: "", cat: CATEGORIES[0], img: "board", modelUrl: null, priceLabel: null, desc: "" })
        }
      >
        + Adaugă produs
      </button>
      {editing && (
        <ProductForm
          key={editing.id}
          draft={editing}
          onSaved={(saved, isNew) => {
            setProducts((prev) =>
              isNew ? [...prev, saved] : prev.map((item) => (item.id === saved.id ? saved : item)),
            );
          }}
          onDone={() => setEditing(null)}
          toast={toast}
        />
      )}
      {products.map((p) => (
        <div className="prow" key={p.id}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={imageSrc(p.img)} alt="" />
          <div>
            <b>{p.name}</b>
            <div style={{ fontSize: 13, color: "var(--soft)" }}>
              {p.cat}
              {p.priceLabel ? ` · ${p.priceLabel}` : ""}
              {p.modelUrl ? " · 3D personalizat" : ""}
            </div>
          </div>
          <div className="b">
            <button type="button" onClick={() => setEditing({ ...p })} disabled={busyId === p.id}>
              Editează
            </button>
            {confirmDeleteId === p.id ? (
              <>
                <button type="button" className="fill" onClick={() => handleDelete(p)} disabled={busyId === p.id}>
                  {busyId === p.id ? "Se șterge..." : "Confirmă ștergerea"}
                </button>
                <button type="button" onClick={() => setConfirmDeleteId(null)} disabled={busyId === p.id}>
                  Anulează
                </button>
              </>
            ) : (
              <button type="button" onClick={() => setConfirmDeleteId(p.id)} disabled={busyId === p.id}>
                Șterge
              </button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}