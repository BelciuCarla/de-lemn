"use client";

import { useEffect, useState } from "react";
import { useSite } from "@/components/providers/SiteProvider";
import { Beams } from "@/components/ui/Beams";
import { SplitWords } from "@/components/ui/SplitWords";
import { STATUSES, STATUS_LABEL } from "@/lib/catalog";
import { findRequest } from "@/lib/store";
import type { TrackingOrder } from "@/lib/store";

export function Tracking() {
  const { trackCode } = useSite();
  const [code, setCode] = useState("");
  const [result, setResult] = useState<TrackingOrder | null | undefined>(undefined); // undefined = not searched yet

  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function search(value: string) {
    setBusy(true);
    setError("");
    try { setResult(await findRequest(value)); }
    catch { setResult(undefined); setError("Nu am putut verifica cererea. Încearcă din nou."); }
    finally { setBusy(false); }
  }
  useEffect(() => {
    if (!trackCode) return;
    let active = true;
    findRequest(trackCode).then(
      (order) => { if (active) setResult(order); },
      () => { if (active) setError("Nu am putut verifica cererea. Încearcă din nou."); },
    );
    return () => { active = false; };
  }, [trackCode]);
  // Keep the search field synchronized after submitting an order.
  const [seenCode, setSeenCode] = useState("");
  if (trackCode && trackCode !== seenCode) {
    setSeenCode(trackCode);
    setCode(trackCode);
  }

  const k = result ? STATUSES.indexOf(result.status) : -1;

  return (
    <section className="band oak" id="urmarire">
      <Beams seed={7} />
      <div className="wrap">
        <h2>
          <SplitWords text="Unde e comanda mea?" />
        </h2>
        <p>Introdu codul primit la trimiterea cererii.</p>
        <form
          className="track"
          onSubmit={(e) => {
            e.preventDefault();
            void search(code);
          }}
        >
          <input aria-label="Cod comandă" placeholder="Codul comenzii" autoComplete="off" value={code} onChange={(e) => setCode(e.target.value)} />
          <button className="fill btn" type="submit" disabled={busy}>
            Verifică
          </button>
        </form>
        <div aria-live="polite">
          {error && <p>{error}</p>}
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
