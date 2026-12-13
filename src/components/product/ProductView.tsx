"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type KeyboardEvent } from "react";
import { TechnicalDrawing } from "@/components/product/TechnicalDrawing";
import { Viewer3D, prefetchModel } from "@/components/ui/Viewer3D";
import { WoodTexture } from "@/components/ui/WoodTexture";
import { REAL_PHOTOS, has3d, imageSrc, isLibraryImage } from "@/lib/catalog";
import { drawingSize } from "@/lib/drawing/layout";
import { drawingFor } from "@/lib/drawings";
import { MAKING_STEPS, PRODUCT_DETAILS, findBySlug, pieceKey, productHref, productPhotos } from "@/lib/products";
import { useStore } from "@/lib/store";
import type { Product } from "@/lib/types";

type Tab = "foto" | "3d" | "2d";
const TAB_LABEL: Record<Tab, string> = { foto: "Foto", "3d": "3D", "2d": "Plan 2D" };

const noSubscribe = () => () => {};
/** true in the browser, false while the server renders (no effect, no extra render). */
const useInBrowser = () => useSyncExternalStore(noSubscribe, () => true, () => false);
/** The tab asked for in the address (?vedere=3d or ?vedere=2d), read once in the browser. */
const useTabFromUrl = () => useSyncExternalStore(noSubscribe, () => new URLSearchParams(location.search).get("vedere"), () => null);

const cm = (mm: number) => (Math.round(mm) / 10).toLocaleString("ro-RO", { maximumFractionDigits: 1 });

/** A product photo: library photos through next/image, uploads as plain <img>. */
function Photo({ img, alt, sizes, priority }: { img: string; alt: string; sizes: string; priority?: boolean }) {
  return isLibraryImage(img) ? (
    <Image src={imageSrc(img)} alt={alt} width={1600} height={1200} sizes={sizes} priority={priority} />
  ) : (
    // eslint-disable-next-line @next/next/no-img-element -- admin uploads are data: or storage URLs
    <img src={imageSrc(img)} alt={alt} />
  );
}

/**
 * The product page body. `seed` is the standard catalog product rendered on the server; once the live
 * catalog (database, edited from the workshop panel) has loaded, the product with this address is shown.
 */
export function ProductView({ seed, slug }: { seed?: Product; slug: string }) {
  const { products } = useStore();
  const hydrated = useInBrowser();

  const product = useMemo(
    // by address only: ids of the live catalog (database) and of the standard catalog are not the same products
    () => findBySlug(products, slug) ?? seed,
    [products, slug, seed],
  );

  if (!product) {
    return (
      <section className="band">
        <div className="wrap">
          {hydrated ? (
            <>
              <h1>Produsul nu a fost găsit</h1>
              <p className="lead">Poate a fost scos din catalog sau adresa are o greșeală.</p>
              <Link className="btn fill" href="/#catalog">
                Înapoi la catalog
              </Link>
            </>
          ) : (
            <p className="lead">Se încarcă produsul…</p>
          )}
        </div>
      </section>
    );
  }
  return <ProductBody key={product.id} product={product} products={products} />;
}

function ProductBody({ product, products }: { product: Product; products: Product[] }) {
  const piece = pieceKey(product);
  const details = piece ? PRODUCT_DETAILS[piece] : undefined;
  const spec = piece ? drawingFor(piece) : undefined;
  const size = spec ? drawingSize(spec) : null;
  const photos = productPhotos(product);
  const tabs: Tab[] = ["foto", ...(has3d(product) ? (["3d"] as Tab[]) : []), ...(spec ? (["2d"] as Tab[]) : [])];

  const urlTab = useTabFromUrl();
  const [picked, setTab] = useState<Tab | null>(null);
  const tab: Tab = picked ?? (urlTab === "3d" || urlTab === "2d" ? (tabs.includes(urlTab) ? urlTab : "foto") : "foto");
  const [photo, setPhoto] = useState(0);
  const stageRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  // A product page opens at the top. (Next keeps the scroll position here because the sticky header,
  // the first thing on the page, always counts as "in view".)
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, []);

  // download the 3D model while the visitor looks at the photos, so the 3D tab opens at once
  useEffect(() => {
    if (!has3d(product)) return;
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (conn?.saveData) return;
    const id = (window.requestIdleCallback ?? ((cb: () => void) => setTimeout(cb, 1200)))(() => prefetchModel(product.modelUrl || product.img));
    return () => (window.cancelIdleCallback ?? clearTimeout)(id as number);
  }, [product]);

  const choose = (t: Tab) => {
    setTab(t);
    const url = new URL(location.href);
    if (t === "foto") url.searchParams.delete("vedere");
    else url.searchParams.set("vedere", t);
    history.replaceState(history.state, "", url);
  };

  const onTabKey = (e: KeyboardEvent) => {
    const i = tabs.indexOf(tab);
    const next = e.key === "ArrowRight" ? tabs[(i + 1) % tabs.length] : e.key === "ArrowLeft" ? tabs[(i - 1 + tabs.length) % tabs.length] : e.key === "Home" ? tabs[0] : e.key === "End" ? tabs[tabs.length - 1] : null;
    if (!next) return;
    e.preventDefault();
    choose(next);
    tabRefs.current[next]?.focus();
  };

  const fullscreen = () => {
    const el = stageRef.current;
    if (!el) return;
    if (document.fullscreenElement) document.exitFullscreen();
    else el.requestFullscreen?.();
  };

  const related = useMemo(() => {
    const same = products.filter((p) => p.id !== product.id && p.cat === product.cat);
    const others = products.filter((p) => p.id !== product.id && p.cat !== product.cat);
    return [...same, ...others].slice(0, 4);
  }, [products, product]);

  const orderHref = `/?comanda=${encodeURIComponent(product.name)}#comanda`;
  const provisional = isLibraryImage(product.img) && !REAL_PHOTOS.has(product.img);

  return (
    <>
      <section className="band pp">
        <div className="wrap">
          <nav className="crumbs" aria-label="Unde ești">
            <ol>
              <li>
                <Link href="/">Acasă</Link>
              </li>
              <li>
                <Link href="/#catalog">Catalog</Link>
              </li>
              <li>{product.cat}</li>
              <li aria-current="page">{product.name}</li>
            </ol>
          </nav>

          <div className="pp-grid">
            <div className="pp-media">
              <div className="pp-tabs" role="tablist" aria-label="Cum vezi produsul">
                {tabs.map((t) => (
                  <button
                    key={t}
                    ref={(el) => {
                      tabRefs.current[t] = el;
                    }}
                    type="button"
                    role="tab"
                    id={`tab-${t}`}
                    aria-selected={tab === t}
                    aria-controls={`panel-${t}`}
                    tabIndex={tab === t ? 0 : -1}
                    onClick={() => choose(t)}
                    onKeyDown={onTabKey}
                  >
                    {TAB_LABEL[t]}
                  </button>
                ))}
                <button type="button" className="pp-fs" onClick={fullscreen} aria-label="Ecran complet">
                  ⤢
                </button>
              </div>

              <div className="pp-stage" ref={stageRef}>
                {tab === "foto" && (
                  <div className="pp-panel pp-photo" role="tabpanel" id="panel-foto" aria-labelledby="tab-foto">
                    <button type="button" className="pp-main" onClick={fullscreen} aria-label="Mărește fotografia">
                      <Photo img={photos[photo]} alt={product.name} sizes="(max-width: 900px) 100vw, 60vw" priority />
                    </button>
                    {photo === 0 && provisional && <span className="ai-tag">imagine provizorie</span>}
                  </div>
                )}
                {tab === "3d" && (
                  <div className="pp-panel" role="tabpanel" id="panel-3d" aria-labelledby="tab-3d">
                    <Viewer3D key={product.id} model={product.modelUrl || product.img} orbitKey={piece} poster={imageSrc(product.img)} label={product.name} />
                  </div>
                )}
                {tab === "2d" && spec && (
                  <div className="pp-panel" role="tabpanel" id="panel-2d" aria-labelledby="tab-2d">
                    <TechnicalDrawing spec={spec} name={product.name} material={details?.material ?? "Lemn masiv"} finish={details?.finish ?? "Ulei natural"} />
                  </div>
                )}
              </div>

              {tab === "foto" && photos.length > 1 && (
                <div className="pp-thumbs" role="group" aria-label="Fotografii">
                  {photos.map((img, i) => (
                    <button key={img} type="button" aria-pressed={photo === i} aria-label={`Fotografia ${i + 1} din ${photos.length}`} onClick={() => setPhoto(i)}>
                      <Photo img={img} alt="" sizes="96px" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="pp-info">
              <span className="cat">{product.cat}</span>
              <h1>{product.name}</h1>
              <p className="lead">{product.desc}</p>

              <div className="pp-cta">
                <span className="pr">{product.priceLabel || "Preț la cerere"}</span>
                {/* a full page load, so the home page reads ?comanda= when it starts and fills the form */}
                <a className="btn fill" href={orderHref}>
                  Cere ofertă
                </a>
              </div>

              <h2 className="pp-h">Specificații</h2>
              <dl className="specs">
                {size && (
                  <>
                    <dt>Dimensiuni (L × l × h)</dt>
                    <dd>
                      {cm(size.l)} × {cm(size.d)} × {cm(size.h)} cm
                    </dd>
                  </>
                )}
                <dt>Material</dt>
                <dd>{details?.material ?? "Lemn masiv"}</dd>
                <dt>Finisaj</dt>
                <dd>{details?.finish ?? "Ulei natural"}</dd>
                {details?.weight && (
                  <>
                    <dt>Greutate</dt>
                    <dd>{details.weight}</dd>
                  </>
                )}
                <dt>Timp de execuție</dt>
                <dd>{details?.time ?? "Stabilim împreună"}</dd>
                <dt>Se poate personaliza</dt>
                <dd>{details?.custom ? `Da: ${details.custom.charAt(0).toLowerCase()}${details.custom.slice(1)}` : "Da, discutăm detaliile"}</dd>
              </dl>
              <p className="note">Dimensiunile sunt standard: se adaptează la comanda ta.</p>
              {spec && tab !== "2d" && (
                <button type="button" className="btn pp-plan" onClick={() => choose("2d")}>
                  Vezi planul 2D cu cote
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="band oak pp-how">
        <WoodTexture kind="pine" />
        <div className="wrap">
          <h2>Cum se face</h2>
          <ol className="how-steps">
            {MAKING_STEPS.map((s, i) => (
              <li key={s.title}>
                <span>{i + 1}</span>
                <b>{s.title}</b>
                <p>{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {related.length > 0 && (
        <section className="band">
          <div className="wrap">
            <h2>Produse asemănătoare</h2>
            <div className="grid rel">
              {related.map((p) => (
                <article className="card" key={p.id}>
                  <div className="ph">
                    <Photo img={p.img} alt={p.name} sizes="(max-width: 600px) 50vw, 300px" />
                  </div>
                  <div className="tx">
                    <span className="cat">{p.cat}</span>
                    <h3>
                      <Link className="stretch" href={productHref(p, products)}>
                        {p.name}
                      </Link>
                    </h3>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
