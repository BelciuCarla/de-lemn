"use client";

import { useEffect, useRef } from "react";

/**
 * A faint layer of real-looking wood behind a section (decorative, hidden from screen readers):
 * - "slice": end grain behind the hero, turning slowly while the hero scrolls away
 * - "pine" / "walnut": long grain behind light / dark bands, drifting slowly (parallax) while they pass
 *
 * The image is set by CSS only once this component has run in the browser, so it never competes with
 * the page's main image, and it is skipped altogether on "save data". With reduced motion the layer
 * stays still. Each layer drives its own ScrollTrigger, so it works on any page (home and product pages).
 *
 * Textures: public/img/textures/, made by scripts/make-textures.mjs. The current ones are generated
 * images (provisional), to be replaced by photos of real wood from the workshop.
 */
export function WoodTexture({ kind }: { kind: "slice" | "pine" | "walnut" }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    const inner = el?.firstElementChild as HTMLElement | null;
    const section = el?.parentElement;
    if (!el || !inner || !section) return;
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (conn?.saveData) return;
    el.classList.add("on"); // CSS now sets the background image and fades the layer in
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let cancelled = false;
    let revert = () => {};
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
      revert();
    };
  }, [kind]);

  return (
    <div ref={ref} className={`wood wood-${kind}`} aria-hidden="true">
      <div className="wood-i" />
    </div>
  );
}
