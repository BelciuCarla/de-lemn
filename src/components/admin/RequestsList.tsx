"use client";

import { STATUSES, STATUS_LABEL } from "@/lib/catalog";
import { deleteRequest, setRequestStatus, useStore } from "@/lib/store";
import type { OrderStatus } from "@/lib/types";

export function RequestsList({ toast }: { toast: (text: string, undo?: () => void) => void }) {
  const { requests } = useStore();
  if (!requests.length) return <p>Nicio cerere încă. Când cineva trimite formularul, apare aici.</p>;

  return (
    <div>
      {requests.map((r) => (
        <div className="req" key={r.id}>
          <div>
            <span className={`badge ${r.status === "nou" ? "nou" : ""}`}>{STATUS_LABEL[r.status]}</span>{" "}
            <span className="meta">
              {r.id} · {r.date}
            </span>
            <h3>{r.type}</h3>
            <p style={{ margin: "0 0 6px" }}>
              <b>{r.name}</b> · {r.contact}
              {r.size ? ` · ${r.size}` : ""}
            </p>
            <p style={{ margin: 0, color: "var(--soft)" }}>{r.msg || "Fără detalii."}</p>
            {r.imgs.length > 0 && (
              <div className="thumbs">
                {r.imgs
                  .filter((s) => s.startsWith("data:image/"))
                  .map((s, i) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img key={i} src={s} alt="Referință trimisă de client" />
                  ))}
              </div>
            )}
          </div>
          <div className="act">
            <label htmlFor={`st-${r.id}`}>Stadiu</label>
            <select id={`st-${r.id}`} value={r.status} onChange={(e) => setRequestStatus(r.id, e.target.value as OrderStatus)}>
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABEL[s]}
                </option>
              ))}
            </select>
            <button type="button" onClick={() => toast(`Cererea ${r.id} a fost ștearsă`, deleteRequest(r.id))}>
              Șterge
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
