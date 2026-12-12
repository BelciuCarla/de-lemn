"use client";

import Image from "next/image";
import { useState } from "react";
import { useSite } from "@/components/providers/SiteProvider";
import { Beams } from "@/components/ui/Beams";
import { prefetchModel } from "@/components/ui/Viewer3D";
import { SplitWords } from "@/components/ui/SplitWords";
import { CATEGORIES, REAL_PHOTOS, has3d, imageSrc, isLibraryImage } from "@/lib/catalog";
import type { Product } from "@/lib/types";

function ProductCard({ p }: { p: Product }) {
  const { requestOrder, open3d } = useSite();
  return (
    <article className="card">
      <div className="ph">
        {isLibraryImage(p.img) ? (
          // Library photos go through next/image: a phone gets a small file, not the 1600 px original.
          <Image src={imageSrc(p.img)} alt={p.name} width={1200} height={900} sizes="(max-width: 600px) 50vw, (max-width: 1024px) 33vw, 300px" />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element -- admin uploads are data: URLs
          <img src={imageSrc(p.img)} alt={p.name} loading="lazy" width={1000} height={753} />
        )}
        {isLibraryImage(p.img) && !REAL_PHOTOS.has(p.img) && <span className="ai-tag">imagine provizorie</span>}
        {has3d(p) && (
          <button
            type="button"
            className="btn b3"
            aria-label={`Vezi ${p.name} în 3D`}
            onPointerEnter={() => prefetchModel(p.img)}
            onFocus={() => prefetchModel(p.img)}
            onTouchStart={() => prefetchModel(p.img)}
            onClick={() => open3d(p)}
          >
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

export function Catalog({ products }: { products: Product[] }) {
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
        <p className="note">Fotografiile marcate „imagine provizorie” sunt generate cu AI și vor fi înlocuite cu poze din atelier.</p>
      </div>
    </section>
  );
}
