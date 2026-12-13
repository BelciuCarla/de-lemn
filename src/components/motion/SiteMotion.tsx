"use client";

import { useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

/**
 * All scroll / entrance animations of the home page, in one place.
 * Everything runs inside gsap.context(), so React can undo it on unmount (and in Strict Mode).
 * The page is fully readable without it: with reduced motion nothing here runs.
 */
export function SiteMotion() {
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.registerPlugin(ScrollTrigger);

    const ctx = gsap.context(() => {
      /* hero entrance */
      gsap.from("#atelier h1 .w>span", { yPercent: 110, duration: 1.1, ease: "power4.out", stagger: 0.06, delay: 0.1 });
      // the lead, buttons and facts are shown from the first paint: they are the page's largest text (LCP)
      gsap.from("#heroRot", { scale: 0.85, rotation: -40, opacity: 0, duration: 1.6, ease: "expo.out" });
      gsap.from(".tag", { x: -30, opacity: 0, duration: 1, delay: 0.9, ease: "power3.out" });
      gsap.to("#heroRot", { rotation: 140, ease: "none", scrollTrigger: { trigger: "#atelier", start: "top top", end: "bottom top", scrub: 1 } });
    });

    // Everything below the hero is prepared once the page has started and the browser is idle, so it
    // does not lengthen the start-up (one long task that delays the first tap on a phone).
    const later = () =>
      ctx.add(() => {
        /* section titles: words rise out of their mask */
        gsap.utils.toArray<HTMLElement>(".site h2").forEach((h) => {
          gsap.from(h.querySelectorAll(".w>span"), { yPercent: 110, duration: 0.9, ease: "power4.out", stagger: 0.05, scrollTrigger: { trigger: h, start: "top 90%", once: true } });
        });

        /* content reveals */
        gsap.from("#craciun .ph", { scale: 1.08, opacity: 0, duration: 1.4, ease: "power3.out", scrollTrigger: { trigger: "#craciun", start: "top 80%", once: true } });
        gsap.from("#poveste .ph", { y: 40, opacity: 0, duration: 1.1, ease: "power3.out", scrollTrigger: { trigger: "#poveste .ph", start: "top 88%", once: true } });
        gsap.from("#steps li", { y: 40, opacity: 0, duration: 0.8, ease: "power3.out", stagger: 0.12, scrollTrigger: { trigger: "#steps", start: "top 88%", once: true } });
        // the catalog comes from the database, so its cards may not be there yet: only animate what exists
        if (document.querySelector("#grid .card")) gsap.set("#grid .card", { y: 50, opacity: 0 });
        if (document.querySelector("#grid .card")) ScrollTrigger.batch("#grid .card", { start: "top 94%", once: true, onEnter: (b) => gsap.to(b, { y: 0, opacity: 1, duration: 0.8, ease: "power3.out", stagger: 0.08 }) });
        gsap.from("#gal figure", { x: 80, opacity: 0, duration: 0.9, ease: "power3.out", stagger: 0.1, scrollTrigger: { trigger: "#gal", start: "top 88%", once: true } });
        gsap.from("#comanda .side", { y: 30, opacity: 0, duration: 0.8, ease: "power3.out", scrollTrigger: { trigger: "#comanda", start: "top 75%", once: true } });

        /* background beams: a slow, gentle drift and a slight turn while each section scrolls past */
        gsap.utils.toArray<HTMLElement>(".site .band, footer.band").forEach((band) => {
          band.querySelectorAll<HTMLElement>(".beam-pair").forEach((pair) => {
            const d = Number(pair.dataset.d) || 1;
            gsap.fromTo(
              pair,
              { y: 50 * d, rotation: `-=${1.5 * d}` },
              { y: -50 * d, rotation: `+=${3 * d}`, ease: "none", scrollTrigger: { trigger: band, start: "top bottom", end: "bottom top", scrub: 1.6 } },
            );
          });
        });

        /* pause looping CSS animations while they are off screen */
        ([["#atelier", "#heroSlice"], ["#mq", "#mq"], ["footer", "footer svg.full"]] as const).forEach(([trigger, target]) =>
          ScrollTrigger.create({ trigger, start: "top bottom", end: "bottom top", onToggle: (s) => document.querySelector(target)?.classList.toggle("paused", !s.isActive) }),
        );
        ScrollTrigger.refresh();
      });
    const idle = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 1200));
    const cancelIdle = window.cancelIdleCallback ?? window.clearTimeout;
    const idleId = idle(later, { timeout: 2500 });

    const refresh = () => ScrollTrigger.refresh();
    window.addEventListener("load", refresh);
    document.fonts?.ready.then(refresh);
    return () => {
      window.removeEventListener("load", refresh);
      cancelIdle(idleId);
      ctx.revert();
    };
  }, []);

  return null;
}
