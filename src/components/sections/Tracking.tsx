"use client";

import { useState } from "react";
import { useSite } from "@/components/providers/SiteProvider";
import { Beams } from "@/components/ui/Beams";
import { SplitWords } from "@/components/ui/SplitWords";
import { STATUSES, STATUS_LABEL } from "@/lib/catalog";
import { findRequest } from "@/lib/store";
import type { OrderRequest } from "@/lib/types";

export function Tracking() {
  const { trackCode } = useSite();
  const [code, setCode] = useState("");
  const [result, setResult] = useState<OrderRequest | null | undefined>(undefined); // undefined = not searched yet

  // After an order is sent, show its status right away (state adjusted during render, not in an effect).
  const [seenCode, setSeenCode] = useState("");
  if (trackCode && trackCode !== seenCode) {
    setSeenCode(trackCode);
    setCode(trackCode);
    setResult(findRequest(trackCode) ?? null);
  }

  const k = result ? STATUSES.indexOf(result.status) : -1;

  return (
    <section className="band oak" id="urmarire">
      <Beams seed={7} />
      <div className="wrap">
        <h2>
          <SplitWords text="Unde e comanda mea?" />
        </h2>
        <p>Introdu codul primit la trimiterea cererii. Încearcă DL-1001.</p>
        <form
          className="track"
          onSubmit={(e) => {
            e.preventDefault();
            setResult(findRequest(code) ?? null);
          }}
        >
          <input aria-label="Cod comandă" placeholder="DL-1001" autoComplete="off" value={code} onChange={(e) => setCode(e.target.value)} />
          <button className="fill btn" type="submit">
            Verifică
          </button>
        </form>
        <div aria-live="polite">
          {result === null && <p style={{ marginTop: 16 }}>Nu găsim codul {code.trim().toUpperCase() || "introdus"}. Verifică-l sau scrie-ne pe Instagram.</p>}
          {result && (
            <>
              <p style={{ marginTop: 16 }}>
                <b>{result.id}</b> · {result.type} · trimisă pe {result.date}
              </p>
              <div className="tl">
                {STATUSES.map((s, i) => (
                  <div key={s} className={i <= k ? "on" : ""}>
                    {STATUS_LABEL[s]}
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
