"use client";

import { useState, type Dispatch, type SetStateAction } from "react";
import { STATUSES, STATUS_LABEL } from "@/lib/catalog";
import type { OrderRequest, OrderStatus } from "@/lib/types";

export function RequestsList({
  requests,
  setRequests,
  toast,
}: {
  requests: OrderRequest[];
  setRequests: Dispatch<SetStateAction<OrderRequest[]>>;
  toast: (text: string, undo?: () => void) => void;
}) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [filter, setFilter] = useState<"toate" | OrderStatus>("toate");

  if (!requests.length) return <p>Nicio cerere încă. Când cineva trimite formularul, apare aici.</p>;

  const visibleRequests = filter === "toate" ? requests : requests.filter((r) => r.status === filter);

  async function handleStatusChange(id: string, status: OrderStatus) {
    setBusyId(id);
    try {
      const res = await fetch(`/api/admin/orders/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = (await res.json()) as { order?: OrderRequest; error?: string };
      if (!res.ok || !data.order) {
        toast(data.error || "Nu am putut actualiza stadiul.");
        return;
      }
      setRequests((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
      toast(`Stadiul cererii ${id} a fost actualizat`);
    } catch {
      toast("Eroare de rețea la actualizarea stadiului.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(id: string) {
    setBusyId(id);
    setConfirmDeleteId(null);
    try {
      const res = await fetch(`/api/admin/orders/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast(data.error || "Nu am putut șterge cererea.");
        return;
      }
      setRequests((prev) => prev.filter((r) => r.id !== id));
      toast(`Cererea ${id} a fost ștearsă`);
    } catch {
      toast("Eroare de rețea la ștergerea cererii.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div>
      <div className="chips" role="group" aria-label="Filtrează cererile după stadiu" style={{ marginTop: 0 }}>
        <button type="button" aria-pressed={filter === "toate"} onClick={() => setFilter("toate")}>
          Toate ({requests.length})
        </button>
        {STATUSES.map((s) => (
          <button key={s} type="button" aria-pressed={filter === s} onClick={() => setFilter(s)}>
            {STATUS_LABEL[s]} ({requests.filter((r) => r.status === s).length})
          </button>
        ))}
      </div>

      {!visibleRequests.length && <p>Nicio cerere în acest stadiu.</p>}

      {visibleRequests.map((r) => (
        <div className="req" key={r.id}>
          <div>
            <span className={`badge ${r.status === "nou" ? "nou" : ""}`}>{STATUS_LABEL[r.status]}</span>{" "}
            <span className="meta">
              {r.id} · {r.date}
            </span>
            <h3>{r.type}</h3>
            <p style={{ margin: "0 0 6px" }}>
              <b>{r.name}</b> · {r.contact} · Cantitate: {r.quantity} buc.
              {r.size ? ` · ${r.size}` : ""}
            </p>
            <p style={{ margin: 0, color: "var(--soft)" }}>{r.msg || "Fără detalii."}</p>
            {r.imgs.length > 0 && (
              <div className="thumbs">
                {r.imgs
                  .filter((s) => s.startsWith("data:image/") || s.startsWith("https://") || s.startsWith("http://"))
                  .map((s, i) => (
                    <a
                      key={i}
                      href={s}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`Deschide poza de referință ${i + 1} pentru ${r.id}`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={s} alt="Referință trimisă de client" />
                    </a>
                  ))}
              </div>
            )}
          </div>
          <div className="act">
            <label htmlFor={`st-${r.id}`}>Stadiu</label>
            <select
              id={`st-${r.id}`}
              value={r.status}
              disabled={busyId === r.id}
              onChange={(e) => handleStatusChange(r.id, e.target.value as OrderStatus)}
            >
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABEL[s]}
                </option>
              ))}
            </select>
            {confirmDeleteId === r.id ? (
              <>
                <button type="button" className="fill" disabled={busyId === r.id} onClick={() => handleDelete(r.id)}>
                  {busyId === r.id ? "Se șterge..." : "Confirmă ștergerea"}
                </button>
                <button type="button" disabled={busyId === r.id} onClick={() => setConfirmDeleteId(null)}>
                  Anulează
                </button>
              </>
            ) : (
              <button type="button" disabled={busyId === r.id} onClick={() => setConfirmDeleteId(r.id)}>
                Șterge
              </button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
