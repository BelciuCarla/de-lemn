"use client";

import { useEffect, useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { createOrderAction } from "@/app/actions/orders";
import { ReferencePhotos, type PickedPhoto } from "@/components/order/ReferencePhotos";
import { useSite } from "@/components/providers/SiteProvider";
import { Beams } from "@/components/ui/Beams";
import { SplitWords } from "@/components/ui/SplitWords";
import Link from "next/link";
import { has3d, imageSrc } from "@/lib/catalog";
import { productHref } from "@/lib/products";
import { EMPTY_ORDER_FIELDS, ORDER_LIMITS, orderFieldsSchema, type OrderFieldName, type OrderFields, type OrderFieldsInput } from "@/lib/orders/schema";
import { EMAIL, INSTAGRAM_URL, PHONE } from "@/lib/site";
import { useStore } from "@/lib/store";
import type { ConfirmedOrder } from "@/server/orders/submitOrder";

const OTHER = "Altceva, descriu mai jos";
const HOW = [
  ["Trimiți ideea", "și, dacă ai, câteva poze de referință."],
  ["Primești un cod", "cu care urmărești comanda oricând."],
  ["Vorbești cu Markus", "despre detalii, esență și preț."],
  ["Piesa intră în lucru", "și vezi pe site în ce stadiu e."],
] as const;
const NETWORK_ERROR = "Nu am putut trimite cererea. Verifică conexiunea la internet și încearcă din nou.";
const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

type Status = "idle" | "submitting" | "error";

/** Message shown under a field, linked to the input for screen readers. */
function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="field-error">
      {message}
    </p>
  );
}

export function OrderForm() {
  const { products } = useStore();
  const { prefill, setTrackCode } = useSite();
  const types = [...products.map((p) => p.name), OTHER];

  const form = useForm<OrderFieldsInput, unknown, OrderFields>({
    resolver: zodResolver(orderFieldsSchema),
    defaultValues: { ...EMPTY_ORDER_FIELDS, productType: types[0] },
    mode: "onTouched", // show an error after the visitor leaves a field, not while typing the first letters
  });
  const { register, handleSubmit, formState, setError, setFocus, reset, getValues, setValue, control } = form;
  const errors = formState.errors;

  const [photos, setPhotos] = useState<PickedPhoto[]>([]);
  const [photoError, setPhotoError] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [serverError, setServerError] = useState("");
  const [sent, setSent] = useState<ConfirmedOrder | null>(null);
  const honeypotRef = useRef<HTMLInputElement>(null);
  const okRef = useRef<HTMLDivElement>(null);
  const errorRef = useRef<HTMLDivElement>(null);

  const productType = useWatch({ control, name: "productType" });
  const extraType = productType && !types.includes(productType) ? productType : null; // e.g. "Plăcuță de agățat" from the engraving tool
  const chosen = products.find((p) => p.name === productType);
  const submitting = status === "submitting";

  // Another section asked to start an order (catalog, Christmas, engraving): leave the
  // confirmation screen during render, as React recommends, then fill the form in an effect.
  const [seenPrefill, setSeenPrefill] = useState(0);
  if (prefill && prefill.nonce !== seenPrefill) {
    setSeenPrefill(prefill.nonce);
    setSent(null);
  }
  useEffect(() => {
    if (!prefill) return;
    reset({ ...getValues(), productType: prefill.type, message: prefill.msg }, { keepErrors: false });
    document.getElementById("comanda")?.scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth" });
    if (location.hash !== "#comanda") history.replaceState(null, "", "#comanda");
    const t = setTimeout(() => setFocus("name"), 500);
    return () => clearTimeout(t);
  }, [prefill, reset, getValues, setFocus]);

  // The catalog arrives from the database after the page has started. When its options appear, the
  // <select> must show the product already chosen (e.g. from "Cere ofertă" on a product page), not
  // whatever option the browser fell back to while the list was still loading.
  const typesKey = types.join("|");
  useEffect(() => {
    setValue("productType", getValues("productType"));
  }, [typesKey, setValue, getValues]);

  useEffect(() => {
    if (sent) okRef.current?.focus();
  }, [sent]);
  useEffect(() => {
    if (status === "error" && serverError) errorRef.current?.focus();
  }, [status, serverError]);

  const submitValid = async (values: OrderFields) => {
    setStatus("submitting");
    setServerError("");
    setPhotoError("");

    const fd = new FormData();
    (Object.keys(values) as OrderFieldName[]).forEach((k) => fd.append(k, String(values[k])));
    photos.forEach((p) => fd.append("images", p.file, p.file.name));
    fd.append("website", honeypotRef.current?.value ?? "");

    try {
      const res = await createOrderAction(fd);
      if (!res.ok) {
        if (res.fieldErrors) {
          const entries = Object.entries(res.fieldErrors) as [OrderFieldName, string][];
          entries.forEach(([k, message]) => setError(k, { type: "server", message }));
          if (entries[0]) setFocus(entries[0][0]);
        }
        if (res.fileError) setPhotoError(res.fileError);
        setServerError(res.message);
        setStatus("error");
        return;
      }
      // Saved on the server: only now show the confirmation.
      setTrackCode(res.order.code);
      setSent(res.order);
      setStatus("idle");
    } catch {
      setServerError(NETWORK_ERROR);
      setStatus("error");
    }
  };

  // Browser-side validation failed: move focus to the first field with an error.
  const submitInvalid = (invalid: Partial<Record<OrderFieldName, unknown>>) => {
    const first = (["name", "contact", "productType", "quantity", "size", "message"] as OrderFieldName[]).find((k) => invalid[k]);
    if (first) setFocus(first);
  };

  // handleSubmit runs Zod in the browser first; only valid values reach submitValid.
  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => handleSubmit(submitValid, submitInvalid)(e);

  const again = () => {
    reset({ ...EMPTY_ORDER_FIELDS, productType: types[0] });
    setPhotos([]);
    setPhotoError("");
    setServerError("");
    setStatus("idle");
    setSent(null);
    setTimeout(() => setFocus("name"), 0);
  };

  /** aria attributes for an input with a possible error. */
  const a11y = (k: OrderFieldName) => ({
    "aria-invalid": errors[k] ? true : undefined,
    "aria-describedby": errors[k] ? `f-${k}-err` : undefined,
  });
  const msgLength = (useWatch({ control, name: "message" }) ?? "").length;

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
              <b>Mulțumim, {sent.name}!</b>
              <p>
                Cererea ta a ajuns la atelier. Codul comenzii este <strong>{sent.code}</strong>: păstrează-l ca să urmărești comanda. Markus te
                contactează la {sent.contact} ca să discutați detaliile și prețul.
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
            <form noValidate onSubmit={onSubmit} aria-busy={submitting || undefined}>
              <fieldset disabled={submitting} className="order-fields">
                <legend className="sr-only">Cererea ta</legend>
                <div className="g2">
                  <div>
                    <label htmlFor="f-name">Nume</label>
                    <input id="f-name" autoComplete="name" maxLength={ORDER_LIMITS.name} {...register("name")} {...a11y("name")} />
                    <FieldError id="f-name-err" message={errors.name?.message} />
                  </div>
                  <div>
                    <label htmlFor="f-contact">Email sau telefon</label>
                    <input id="f-contact" autoComplete="email" inputMode="email" maxLength={ORDER_LIMITS.contact} {...register("contact")} {...a11y("contact")} />
                    <FieldError id="f-contact-err" message={errors.contact?.message} />
                  </div>
                </div>
                <div className="g2">
                  <div>
                    <label htmlFor="f-productType">Ce vrei să facem?</label>
                    <select id="f-productType" {...register("productType")} {...a11y("productType")}>
                      {extraType && <option>{extraType}</option>}
                      {types.map((t) => (
                        <option key={t}>{t}</option>
                      ))}
                    </select>
                    <FieldError id="f-productType-err" message={errors.productType?.message} />
                  </div>
                  <div>
                    <label htmlFor="f-size">Dimensiuni aproximative</label>
                    <input id="f-size" placeholder="ex. 40 × 25 cm" maxLength={ORDER_LIMITS.size} {...register("size")} {...a11y("size")} />
                    <FieldError id="f-size-err" message={errors.size?.message} />
                  </div>
                </div>
                <div className="g2">
                  <div>
                    <label htmlFor="f-quantity">Cantitate (bucăți)</label>
                    <input id="f-quantity" type="number" inputMode="numeric" min={1} step={1} {...register("quantity")} {...a11y("quantity")} />
                    <FieldError id="f-quantity-err" message={errors.quantity?.message} />
                  </div>
                </div>

                {/* The chosen piece: its photo and a link to its page (3D and the plan live there, so the
                    home page never loads the 3D viewer, which is heavy on phones). */}
                {chosen && (
                  <div className="f3d">
                    {/* eslint-disable-next-line @next/next/no-img-element -- library photo, an upload or a storage URL */}
                    <img src={imageSrc(chosen.img)} alt={chosen.name} loading="lazy" />
                    <p>
                      <b>{chosen.name}</b>
                      {chosen.desc}{" "}
                      <Link href={productHref(chosen, products, has3d(chosen) ? "3d" : undefined)}>
                        {has3d(chosen) ? "Vezi piesa în 3D și planul cu cote" : "Vezi detaliile piesei"}
                      </Link>
                    </p>
                  </div>
                )}

                <div>
                  <label htmlFor="f-message">
                    Detalii: text, model, esență, termen{" "}
                    <span className="cnt">
                      {msgLength}/{ORDER_LIMITS.message}
                    </span>
                  </label>
                  <textarea id="f-message" rows={4} maxLength={ORDER_LIMITS.message} {...register("message")} {...a11y("message")} />
                  <FieldError id="f-message-err" message={errors.message?.message} />
                </div>

                <ReferencePhotos
                  photos={photos}
                  onChange={(p) => {
                    setPhotos(p);
                    setPhotoError("");
                  }}
                  disabled={submitting}
                  serverError={photoError}
                />

                {/* Spam trap: hidden from people and screen readers; bots fill it in. */}
                <div className="hp" aria-hidden="true">
                  <label htmlFor="f-website">Website</label>
                  <input id="f-website" ref={honeypotRef} name="website" type="text" tabIndex={-1} autoComplete="off" />
                </div>
              </fieldset>

              {status === "error" && serverError && (
                <div className="form-error" role="alert" tabIndex={-1} ref={errorRef}>
                  {serverError}
                </div>
              )}

              <button className="btn fill submit" type="submit" disabled={submitting}>
                {submitting ? (
                  <>
                    <span className="spinner" aria-hidden="true" /> Se trimite…
                  </>
                ) : status === "error" ? (
                  "Încearcă din nou"
                ) : (
                  "Trimite cererea"
                )}
              </button>
              <p className="sr-only" role="status" aria-live="polite">
                {submitting ? "Se trimite cererea" : ""}
              </p>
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
