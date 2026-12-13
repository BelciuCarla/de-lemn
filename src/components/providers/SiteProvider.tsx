"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

/**
 * Cross-section actions on the home page:
 * - requestOrder: fill the order form (product + message) and scroll to it
   (also from a product page, which links here as /?comanda=<product name>#comanda)
 * - trackCode: the last order code, so "Vezi stadiul comenzii" can fill the tracking box
 */
type Prefill = { type: string; msg: string; nonce: number };

type SiteContextValue = {
  prefill: Prefill | null;
  requestOrder: (type: string, msg?: string) => void;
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
  const [trackCode, setTrackCode] = useState("");

  const requestOrder = useCallback((type: string, msg = "") => {
    setPrefill({ type, msg, nonce: Date.now() });
  }, []);

  // "Cere ofertă" on a product page opens /?comanda=<product>#comanda: fill the form, then tidy the address
  useEffect(() => {
    const url = new URL(location.href);
    const product = url.searchParams.get("comanda");
    if (!product) return;
    // after the first paint, once the order form is on the page
    const t = setTimeout(() => {
      requestOrder(product.slice(0, 120));
      url.searchParams.delete("comanda");
      history.replaceState(history.state, "", url);
    }, 0);
    return () => clearTimeout(t);
  }, [requestOrder]);

  const value = useMemo(
    () => ({ prefill, requestOrder, trackCode, setTrackCode }),
    [prefill, requestOrder, trackCode],
  );

  return (
    <SiteContext.Provider value={value}>
      {children}
    </SiteContext.Provider>
  );
}
