"use client";

import { useState } from "react";
import { useSite } from "@/components/providers/SiteProvider";
import { Beams } from "@/components/ui/Beams";
import { SplitWords } from "@/components/ui/SplitWords";
import { CATEGORIES, has3d, imageSrc } from "@/lib/catalog";
import { useStore } from "@/lib/store";
import type { Product } from "@/lib/types";

function ProductCard({ p }: { p: Product }) {
  const { requestOrder, open3d } = useSite();
  return (
    <article className="card">
      <div className="ph">
        {/* eslint-disable-next-line @next/next/no-img-element -- admin uploads are data: URLs */}
        <img src={imageSrc(p.img)} alt={p.name} loading="lazy" width={1000} height={753} />
        {has3d(p) && (
          <button type="button" className="btn b3" aria-label={`Vezi ${p.name} în 3D`} onClick={() => open3d(p)}>
            ↻ 3D
          </button>
        )}
      </div>
      <div className="tx">
        <span className="cat">{p.cat}</span>
        <h3>{p.name}</h3>
        <p>{p.desc}</p>
        <div className="ft">
          <span className="pr">{p.priceLabel || "Preț la cerere"}</span>
          <button type="button" className="btn ask" onClick={() => requestOrder(p.name)}>
            Cere ofertă
          </button>
        </div>
      </div>
    </article>
  );
}

export function Catalog() {
  const { products } = useStore();
  const [cat, setCat] = useState<string>("Toate");
  const list = products.filter((p) => cat === "Toate" || p.cat === cat);

  return (
    <section className="band" id="catalog">
      <Beams seed={3} />
      <div className="wrap">
        <h2>
          <SplitWords text="Catalog" />
        </h2>
        <p className="lead">Fiecare piesă se poate adapta: dimensiune, esență de lemn, text gravat. Pentru piesele personalizate, discutăm detaliile și prețul împreună.</p>
        <div className="chips" role="group" aria-label="Filtrează după categorie">
          {["Toate", ...CATEGORIES].map((c) => (
            <button key={c} type="button" aria-pressed={c === cat} onClick={() => setCat(c)}>
              {c}
            </button>
          ))}
        </div>
        <div className="grid" id="grid">
          {list.length ? list.map((p) => <ProductCard key={p.id} p={p} />) : <p>Nicio piesă în categoria asta încă.</p>}
        </div>
        <p className="note">Fotografii generate cu AI, provizorii, după tipurile de lucrări de pe Instagram-ul @de.lemn. Le înlocuim cu pozele reale.</p>
      </div>
    </section>
  );
}
