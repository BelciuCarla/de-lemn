"use client";

import { useEffect, useRef } from "react";

/**
 * A faint layer of real-looking wood behind a section (decorative, hidden from screen readers):
 * - "slice": end grain behind the hero, turning slowly while the hero scrolls away
 * - "pine" / "walnut": long grain behind light / dark bands, drifting slowly (parallax) while they pass
 *
 * The texture is drawn on a <canvas> once this component runs in the browser. A canvas is never a
 * "largest contentful paint" candidate, so this big, deliberately late image cannot make the page look
 * slow to Core Web Vitals, and it never competes with the page's own content. Skipped altogether on
 * "save data". With reduced motion the layer stays still. Each layer drives its own ScrollTrigger, so it
 * works on any page (home and product pages).
 *
 * Textures: public/img/textures/, made by scripts/make-textures.mjs. The current ones are generated
 * images (provisional), to be replaced by photos of real wood from the workshop.
 */
/** Loads the AVIF texture, or the JPEG where AVIF is not supported. Phones get the smaller files. */
function loadTexture(kind: string): Promise<HTMLImageElement> {
  const name = matchMedia("(max-width: 700px)").matches ? `${kind}-sm` : kind;
  const load = (src: string) =>
    new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.decoding = "async";
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = src;
    });
  return load(`/img/textures/${name}.avif`).catch(() => load(`/img/textures/${name}.jpg`));
}

/** Paints the texture into the canvas at its current size: the slice covers it, long grain repeats sideways. */
function paint(canvas: HTMLCanvasElement, img: HTMLImageElement, kind: string) {
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  const w = Math.max(1, Math.round(canvas.clientWidth * dpr)), h = Math.max(1, Math.round(canvas.clientHeight * dpr));
  if (canvas.width !== w || canvas.height !== h) Object.assign(canvas, { width: w, height: h });
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.clearRect(0, 0, w, h);
  if (kind === "slice") {
    const k = Math.max(w / img.naturalWidth, h / img.naturalHeight);
    const dw = img.naturalWidth * k, dh = img.naturalHeight * k;
    ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
  } else {
    const tw = (img.naturalWidth / img.naturalHeight) * h; // one tile as tall as the layer
    for (let x = (w / 2) % tw - tw; x < w; x += tw) ctx.drawImage(img, x, 0, tw, h);
  }
}

export function WoodTexture({ kind }: { kind: "slice" | "pine" | "walnut" }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    const inner = el?.firstElementChild as HTMLElement | null;
    const section = el?.parentElement;
    if (!el || !inner || !section) return;
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (conn?.saveData) return;
    if (getComputedStyle(el).display === "none") return; // hidden on this screen size: do not even download it

    let cancelled = false;
    let revert = () => {};
    const canvas = inner.querySelector("canvas")!;
    let resize: ResizeObserver | undefined;
    loadTexture(kind)
      .then((img) => {
        if (cancelled) return;
        paint(canvas, img, kind);
        el.classList.add("on"); // fades the layer in
        resize = new ResizeObserver(() => paint(canvas, img, kind));
        resize.observe(canvas);
      })
      .catch(() => {}); // no texture is fine: it is decoration
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return () => {
        cancelled = true;
        resize?.disconnect();
      };
    }

    (async () => {
      const [{ default: gsap }, { ScrollTrigger }] = await Promise.all([import("gsap"), import("gsap/ScrollTrigger")]);
      if (cancelled) return;
      gsap.registerPlugin(ScrollTrigger);
      const phone = matchMedia("(max-width: 700px)").matches;
      const willChange = (on: boolean) => (inner.style.willChange = on ? "transform" : "auto");
      const ctx = gsap.context(() => {
        if (kind === "slice") {
          // turns against the hero disc (which turns forward), and more slowly
          gsap.fromTo(
            inner,
            { rotation: 0, scale: 1 },
            { rotation: phone ? -14 : -24, scale: 1.04, ease: "none", scrollTrigger: { trigger: section, start: "top top", end: "bottom top", scrub: 1.2, onToggle: (s) => willChange(s.isActive) } },
          );
        } else {
          const dir = kind === "pine" ? 1 : -1; // pine and walnut drift in opposite directions along the grain
          gsap.fromTo(
            inner,
            { yPercent: -8, xPercent: -3 * dir },
            { yPercent: 8, xPercent: 3 * dir, ease: "none", scrollTrigger: { trigger: section, start: "top bottom", end: "bottom top", scrub: 1.5, onToggle: (s) => willChange(s.isActive) } },
          );
        }
      });
      revert = () => ctx.revert();
    })();
    return () => {
      cancelled = true;
      resize?.disconnect();
      revert();
    };
  }, [kind]);

  return (
    <div ref={ref} className={`wood wood-${kind}`} aria-hidden="true">
      <div className="wood-i">
        <canvas />
      </div>
    </div>
  );
}
