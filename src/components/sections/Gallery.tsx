"use client";

import Image from "next/image";
import { useRef } from "react";
import { Beams } from "@/components/ui/Beams";
import { SplitWords } from "@/components/ui/SplitWords";
import { GALLERY } from "@/lib/catalog";

/** Horizontal, snap-scrolling gallery with ← → buttons and arrow-key support. */
export function Gallery() {
  const ref = useRef<HTMLDivElement>(null);
  const step = (dir: number) => {
    const el = ref.current;
    if (!el?.firstElementChild) return;
    const smooth = !matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: dir * ((el.firstElementChild as HTMLElement).offsetWidth + 16), behavior: smooth ? "smooth" : "auto" });
  };

  return (
    <section className="band oak" id="galerie">
      <Beams seed={5} />
      <div className="wrap">
        <div className="ghead">
          <div>
            <h2>
              <SplitWords text="Galerie" />
            </h2>
            <p style={{ margin: 0 }}>Tipuri de lucrări din atelier.</p>
          </div>
          <div className="row" style={{ margin: 0 }}>
            <button type="button" aria-label="Lucrarea anterioară" onClick={() => step(-1)}>
              ←
            </button>
            <button type="button" aria-label="Lucrarea următoare" onClick={() => step(1)}>
              →
            </button>
          </div>
        </div>
        <div
          className="gal"
          id="gal"
          ref={ref}
          tabIndex={0}
          aria-label="Galerie de lucrări; folosește săgețile stânga și dreapta"
          onKeyDown={(e) => {
            if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
            e.preventDefault();
            step(e.key === "ArrowLeft" ? -1 : 1);
          }}
        >
          {GALLERY.map((g) => (
            <figure key={g.img}>
              <div className="ph">
                <Image src={`/img/${g.img}.jpg`} alt={g.title} width={1000} height={753} />
              </div>
              <figcaption>
                {g.title}
                <span>{g.sub}</span>
              </figcaption>
            </figure>
          ))}
        </div>
        <p className="note">Imagini generate cu AI, provizorii. Aici intră fotografiile de la Patri și cele de pe Instagram.</p>
      </div>
    </section>
  );
}
