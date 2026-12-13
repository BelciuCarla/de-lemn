"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { useSite } from "@/components/providers/SiteProvider";
import { Beams } from "@/components/ui/Beams";
import { SplitWords } from "@/components/ui/SplitWords";
import { CATEGORIES, REAL_PHOTOS, imageSrc, isLibraryImage } from "@/lib/catalog";
import { productHref } from "@/lib/products";
import { useStore } from "@/lib/store";
import type { Product } from "@/lib/types";

/** A catalog card. The whole card opens the product page (photos, 3D and the 2D plan). */
function ProductCard({ p, all }: { p: Product; all: Product[] }) {
  const { requestOrder } = useSite();
  return (
    <article className="card">
      <div className="ph">
        {isLibraryImage(p.img) ? (
          // Library photos go through next/image: a phone gets a small file, not the 1600 px original.
          <Image src={imageSrc(p.img)} alt="" width={1200} height={900} sizes="(max-width: 600px) 50vw, (max-width: 1024px) 33vw, 300px" />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element -- admin uploads are data: URLs
          <img src={imageSrc(p.img)} alt="" loading="lazy" width={1000} height={753} />
        )}
        {isLibraryImage(p.img) && !REAL_PHOTOS.has(p.img) && <span className="ai-tag">imagine provizorie</span>}
      </div>
      <div className="tx">
        <span className="cat">{p.cat}</span>
        <h3>
          {/* stretched link: its ::after covers the whole card */}
          <Link className="stretch" href={productHref(p, all)}>
            {p.name}
          </Link>
        </h3>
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
        {/* title and filters share one line, so the first products show right under the hero */}
        <div className="cat-head">
          <h2>
            <SplitWords text="Catalog" />
          </h2>
          <div className="chips" role="group" aria-label="Filtrează după categorie">
            {["Toate", ...CATEGORIES].map((c) => (
              <button key={c} type="button" aria-pressed={c === cat} onClick={() => setCat(c)}>
                {c}
              </button>
            ))}
          </div>
        </div>
        <div className="grid" id="grid">
          {list.length ? list.map((p) => <ProductCard key={p.id} p={p} all={products} />) : <p>Nicio piesă în categoria asta încă.</p>}
        </div>
        <p className="lead cat-lead">Fiecare piesă se poate adapta: dimensiune, esență de lemn, text gravat. Pentru piesele personalizate, discutăm detaliile și prețul împreună.</p>
        <p className="note">
          Unele fotografii din catalog sunt variante mai curate, făcute cu AI pornind de la poza piesei reale; pozele originale sunt în
          galerie. Cele marcate „imagine provizorie” sunt generate cu AI și vor fi înlocuite cu poze din atelier.
        </p>
      </div>
    </section>
  );
}
