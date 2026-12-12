"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { useSite } from "@/components/providers/SiteProvider";
import { Beams } from "@/components/ui/Beams";
import { prefetchModel } from "@/components/ui/Viewer3D";
import { SplitWords } from "@/components/ui/SplitWords";
import { CATEGORIES, REAL_PHOTOS, has3d, imageSrc, isLibraryImage } from "@/lib/catalog";
import { useStore } from "@/lib/store";
import type { Product } from "@/lib/types";

type NetInfo = { saveData?: boolean; effectiveType?: string };

/**
 * On touch screens there is no "hover" before a tap, so a card that stays in view for half a
 * second downloads its 3D model in the background (only on a fast connection, never on "save data").
 */
function usePrefetchWhenSeen(model: string | null) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || !model || !matchMedia("(hover: none)").matches) return;
    const net = (navigator as Navigator & { connection?: NetInfo }).connection;
    if (net?.saveData || (net?.effectiveType && net.effectiveType !== "4g")) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const io = new IntersectionObserver(
      ([e]) => {
        clearTimeout(timer);
        if (e.isIntersecting) timer = setTimeout(() => (prefetchModel(model), io.disconnect()), 500);
      },
      { threshold: 0.6 },
    );
    io.observe(el);
    return () => (clearTimeout(timer), io.disconnect());
  }, [model]);
  return ref;
}

function ProductCard({ p }: { p: Product }) {
  const { requestOrder, open3d } = useSite();
  const cardRef = usePrefetchWhenSeen(has3d(p) ? p.img : null);
  return (
    <article className="card" ref={cardRef}>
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
          <span className="pr">Preț la cerere</span>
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
        <p className="lead">Fiecare piesă se poate adapta: dimensiune, esență de lemn, text gravat. Prețul îl stabilește Markus, direct cu tine.</p>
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
        <p className="note">
          Unele fotografii din catalog sunt variante mai curate, făcute cu AI pornind de la poza piesei reale; pozele originale sunt în
          galerie. Cele marcate „imagine provizorie” sunt generate cu AI și vor fi înlocuite cu poze din atelier.
        </p>
      </div>
    </section>
  );
}
