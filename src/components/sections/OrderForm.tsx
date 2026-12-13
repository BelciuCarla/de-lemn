"use client";

import { useEffect, useRef, useState } from "react";
import { useSite } from "@/components/providers/SiteProvider";
import { Beams } from "@/components/ui/Beams";
import { SplitWords } from "@/components/ui/SplitWords";
import { Viewer3D } from "@/components/ui/Viewer3D";
import { has3d, imageSrc } from "@/lib/catalog";
import { downscaleImage } from "@/lib/image";
import { EMAIL, INSTAGRAM_URL, PHONE } from "@/lib/site";
import { addRequest, useStore } from "@/lib/store";
import type { TrackingOrder } from "@/lib/store";
import { isValidContact, isValidQuantity } from "@/lib/validation";

const OTHER = "Altceva, descriu mai jos";
const EMPTY = { name: "", contact: "", type: "", quantity: "1", size: "", msg: "" };
const HOW = [
  ["Trimiți ideea", "și, dacă ai, câteva poze de referință."],
  ["Primești un cod", "cu care urmărești comanda oricând."],
  ["Vorbești cu Markus", "despre detalii, esență și preț."],
  ["Piesa intră în lucru", "și vezi pe site în ce stadiu e."],
] as const;

export function OrderForm() {
  const { products } = useStore();
  const { prefill, setTrackCode } = useSite();
  const [form, setForm] = useState(EMPTY);
  const [imgs, setImgs] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [sent, setSent] = useState<TrackingOrder | null>(null);
  const [busy, setBusy] = useState(false);
  const [fileKey, setFileKey] = useState(0); // remounts the file input after a reset
  const nameRef = useRef<HTMLInputElement>(null);
  const contactRef = useRef<HTMLInputElement>(null);
  const okRef = useRef<HTMLDivElement>(null);

  const types = [...products.map((p) => p.name), OTHER];
  const type = form.type || types[0];
  const extraType = !types.includes(type) ? type : null; // e.g. "Plăcuță de agățat" from the engraving tool
  const chosen = products.find((p) => p.name === type);

  // Another section asked to start an order (prefill changed): fill the form.
  // State is adjusted during render, as React recommends, instead of inside an effect.
  const [seenPrefill, setSeenPrefill] = useState(0);
  if (prefill && prefill.nonce !== seenPrefill) {
    setSeenPrefill(prefill.nonce);
    setSent(null);
    setForm((f) => ({ ...f, type: prefill.type, msg: prefill.msg }));
  }

  // ...then scroll here and focus the name (side effects only, no state).
  useEffect(() => {
    if (!prefill) return;
    document.getElementById("comanda")?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    if (location.hash !== "#comanda") history.replaceState(null, "", "#comanda");
    const t = setTimeout(() => nameRef.current?.focus({ preventScroll: true }), 500);
    return () => clearTimeout(t);
  }, [prefill]);

  useEffect(() => {
    if (sent) okRef.current?.focus();
  }, [sent]);

  const set = (k: keyof typeof EMPTY) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const onFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = [...(e.target.files ?? [])].slice(0, 6);
    const out: string[] = [];
    for (const f of files) {
      try {
        out.push(await downscaleImage(f, 240));
      } catch {
        /* skip unreadable files */
      }
    }
    setImgs(out);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = form.name.trim();
    const contact = form.contact.trim();
    if (!name) {
      setError("Scrie-ne numele tău.");
      nameRef.current?.focus();
      return;
    }
    if (!isValidContact(contact)) {
      setError("Lasă un email valid sau un număr de telefon, ca Markus să te poată contacta.");
      contactRef.current?.focus();
      return;
    }
    const quantity = Number(form.quantity);
    if (!isValidQuantity(quantity)) {
      setError("Alege o cantitate validă, de cel puțin o bucată.");
      return;
    }
    setError("");
    setBusy(true);
    try {
      const req = await addRequest({ name, contact, type, quantity, size: form.size.trim(), msg: form.msg.trim(), imgs });
      setTrackCode(req.id);
      setSent(req);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Nu am putut trimite cererea.");
    } finally {
      setBusy(false);
    }
  };

  const again = () => {
    setForm(EMPTY);
    setImgs([]);
    setFileKey((k) => k + 1);
    setSent(null);
    setTimeout(() => nameRef.current?.focus(), 0);
  };

  return (
    <section className="band" id="comanda">
      <Beams seed={6} />
      <div className="wrap two order-grid">
        <div>
          <h2>
            <SplitWords text="Comandă o piesă unicat" />
          </h2>
          <p className="lead">
            Spune-ne ce ai în minte. Nu afișăm prețuri pentru piesele personalizate: Markus te contactează și stabilește prețul direct cu tine.
          </p>

          {sent ? (
            <div className="ok" tabIndex={-1} ref={okRef}>
              <b>Mulțumim, {form.name.trim()}!</b>
              <p>
                Cererea ta a ajuns la atelier. Codul comenzii este <strong>{sent.id}</strong>. Markus te contactează la {form.contact.trim()} ca să discutați
                detaliile și prețul.
              </p>
              <div className="row">
                <a className="btn" href="#urmarire" style={{ color: "#F4F0E6", borderColor: "#F4F0E6" }}>
                  Vezi stadiul comenzii
                </a>
                <button type="button" className="btn" style={{ color: "#F4F0E6", borderColor: "#F4F0E6" }} onClick={again}>
                  Trimite altă cerere
                </button>
              </div>
            </div>
          ) : (
            <form noValidate onSubmit={submit}>
              <div className="g2">
                <div>
                  <label htmlFor="f-name">Nume</label>
                  <input id="f-name" ref={nameRef} required autoComplete="name" value={form.name} onChange={set("name")} />
                </div>
                <div>
                  <label htmlFor="f-contact">Email sau telefon</label>
                  <input id="f-contact" ref={contactRef} required autoComplete="email" inputMode="email" value={form.contact} onChange={set("contact")} />
                </div>
              </div>
              <div className="g2">
                <div>
                  <label htmlFor="f-type">Ce vrei să facem?</label>
                  <select id="f-type" value={type} onChange={set("type")}>
                    {extraType && <option>{extraType}</option>}
                    {types.map((t) => (
                      <option key={t}>{t}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="f-size">Dimensiuni aproximative</label>
                  <input id="f-size" placeholder="ex. 40 × 25 cm" value={form.size} onChange={set("size")} />
                </div>
              </div>

              <div>
                <label htmlFor="f-quantity">Cantitate (bucăți)</label>
                <input id="f-quantity" type="number" min="1" max="2147483647" step="1" required value={form.quantity} onChange={set("quantity")} />
              </div>

              {chosen && (
                <div className="f3d">
                  {has3d(chosen) ? (
                    <Viewer3D key={chosen.id} model={chosen.modelUrl || chosen.img} poster={imageSrc(chosen.img)} label={chosen.name} compact inline />
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={imageSrc(chosen.img)} alt={chosen.name} />
                  )}
                  <p>
                    <b>{chosen.name}</b>
                    {has3d(chosen) ? "Trage de model ca să vezi piesa din toate părțile (model 3D generat cu AI). " : ""}
                    {chosen.desc}
                  </p>
                </div>
              )}

              <div>
                <label htmlFor="f-msg">Detalii: text, model, esență, termen</label>
                <textarea id="f-msg" rows={4} value={form.msg} onChange={set("msg")} />
              </div>
              <div className="drop">
                <label htmlFor="f-files">Imagini de referință (opțional, maxim 6)</label>
                <input key={fileKey} type="file" id="f-files" accept="image/*" multiple onChange={onFiles} />
                <div className="thumbs">
                  {imgs.map((s, i) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img key={i} src={s} alt="Imagine de referință" />
                  ))}
                </div>
              </div>
              <p role="alert" style={{ color: "#b3402a", fontWeight: 600, minHeight: "1.6em", margin: "8px 0 0" }}>
                {error}
              </p>
              <button className="btn fill" type="submit" disabled={busy}>
                {busy ? "Se trimite..." : "Trimite cererea"}
              </button>
            </form>
          )}

        </div>

        <aside className="side">
          <h3>Cum decurge</h3>
          <ol className="how">
            {HOW.map(([title, text]) => (
              <li key={title}>
                <b>{title}</b>
                <span>{text}</span>
              </li>
            ))}
          </ol>
          <h3>Contact direct</h3>
          <div className="contact">
            <a className="ci" href={INSTAGRAM_URL}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="1" fill="currentColor" /></svg>
              <span><small>Instagram</small>@de.lemn</span>
            </a>
            <div className="ci">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3h4l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2z" /></svg>
              <span><small>Telefon</small>{PHONE ?? "de completat"}</span>
            </div>
            <div className="ci">
              <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 7l9 6 9-6" /></svg>
              <span><small>Email</small>{EMAIL ?? "de completat"}</span>
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
}
