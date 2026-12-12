"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { Product } from "@/lib/types";
import { Model3DDialog } from "@/components/ui/Model3DDialog";
import { warmUpViewer } from "@/components/ui/Viewer3D";

/**
 * Cross-section actions on the home page:
 * - requestOrder: fill the order form (product + message) and scroll to it
 * - open3d: show a product in the 3D dialog
 * - trackCode: the last order code, so "Vezi stadiul comenzii" can fill the tracking box
 */
type Prefill = { type: string; msg: string; nonce: number };

type SiteContextValue = {
  prefill: Prefill | null;
  requestOrder: (type: string, msg?: string) => void;
  open3d: (p: Product) => void;
  trackCode: string;
  setTrackCode: (code: string) => void;
};

const SiteContext = createContext<SiteContextValue | null>(null);

export function useSite() {
  const ctx = useContext(SiteContext);
  if (!ctx) throw new Error("useSite must be used inside <SiteProvider>");
  return ctx;
}

export function SiteProvider({ children }: { children: React.ReactNode }) {
  const [prefill, setPrefill] = useState<Prefill | null>(null);
  const [dialogProduct, setDialogProduct] = useState<Product | null>(null);
  const [trackCode, setTrackCode] = useState("");

  // Load the 3D viewer code and prepare the renderer while the visitor reads the page (after it
  // has loaded, when the browser is idle), so the first "3D" click does not wait for either.
  // Skipped on "save data".
  useEffect(() => {
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (conn?.saveData) return;
    const run = () => (window.requestIdleCallback ?? ((cb: () => void) => setTimeout(cb, 1500)))(() => void warmUpViewer(), { timeout: 5000 });
    if (document.readyState === "complete") run();
    else window.addEventListener("load", run, { once: true });
    return () => window.removeEventListener("load", run);
  }, []);

  const requestOrder = useCallback((type: string, msg = "") => {
    setPrefill({ type, msg, nonce: Date.now() });
  }, []);

  const value = useMemo(
    () => ({ prefill, requestOrder, open3d: setDialogProduct, trackCode, setTrackCode }),
    [prefill, requestOrder, trackCode],
  );

  return (
    <SiteContext.Provider value={value}>
      {children}
      <Model3DDialog
        product={dialogProduct}
        onClose={() => setDialogProduct(null)}
        onOrder={(p) => {
          setDialogProduct(null);
          requestOrder(p.name);
        }}
      />
    </SiteContext.Provider>
  );
}
