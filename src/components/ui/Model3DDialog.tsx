"use client";

import { useEffect, useRef } from "react";
import { imageSrc } from "@/lib/catalog";
import type { Product } from "@/lib/types";
import { Viewer3D } from "./Viewer3D";

type Props = { product: Product | null; onClose: () => void; onOrder: (p: Product) => void };

/** Native <dialog> with the product's 3D model. Closes on ✕, Escape or a click on the backdrop. */
export function Model3DDialog({ product, onClose, onOrder }: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (product && !d.open) d.showModal();
    if (!product && d.open) d.close();
  }, [product]);

  return (
    <dialog
      ref={ref}
      className="dlg"
      aria-labelledby="dlgT"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
    >
      {product && (
        <>
          <div className="dh">
            <div>
              <h3 id="dlgT">{product.name}</h3>
              <p>{product.desc}</p>
            </div>
            <button type="button" className="btn x" aria-label="Închide" onClick={onClose}>
              ✕
            </button>
          </div>
          <Viewer3D key={product.id} model={product.modelUrl || product.img} poster={imageSrc(product.img)} label={product.name} />
          <div className="row" style={{ marginTop: 14 }}>
            <button type="button" className="btn fill" onClick={() => onOrder(product)}>
              Cere ofertă
            </button>
          </div>
        </>
      )}
    </dialog>
  );
}
