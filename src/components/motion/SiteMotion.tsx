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
      gsap.from("#atelier .lead, #atelier .row, #atelier .facts", { y: 24, opacity: 0, duration: 0.9, ease: "power3.out", stagger: 0.12, delay: 0.45 });
      gsap.from("#heroRot", { scale: 0.85, rotation: -40, opacity: 0, duration: 1.6, ease: "expo.out" });
      gsap.from(".tag", { x: -30, opacity: 0, duration: 1, delay: 0.9, ease: "power3.out" });
      gsap.to("#heroRot", { rotation: 140, ease: "none", scrollTrigger: { trigger: "#atelier", start: "top top", end: "bottom top", scrub: 1 } });

      /* section titles: words rise out of their mask */
      gsap.utils.toArray<HTMLElement>(".site h2").forEach((h) => {
        gsap.from(h.querySelectorAll(".w>span"), { yPercent: 110, duration: 0.9, ease: "power4.out", stagger: 0.05, scrollTrigger: { trigger: h, start: "top 90%", once: true } });
      });

      /* content reveals */
      gsap.from("#craciun .ph", { scale: 1.08, opacity: 0, duration: 1.4, ease: "power3.out", scrollTrigger: { trigger: "#craciun", start: "top 80%", once: true } });
      gsap.from("#poveste .ph", { y: 40, opacity: 0, duration: 1.1, ease: "power3.out", scrollTrigger: { trigger: "#poveste .ph", start: "top 88%", once: true } });
      gsap.from("#steps li", { y: 40, opacity: 0, duration: 0.8, ease: "power3.out", stagger: 0.12, scrollTrigger: { trigger: "#steps", start: "top 88%", once: true } });
      gsap.set("#grid .card", { y: 50, opacity: 0 });
      ScrollTrigger.batch("#grid .card", { start: "top 94%", once: true, onEnter: (b) => gsap.to(b, { y: 0, opacity: 1, duration: 0.8, ease: "power3.out", stagger: 0.08 }) });
      gsap.from("#gal figure", { x: 80, opacity: 0, duration: 0.9, ease: "power3.out", stagger: 0.1, scrollTrigger: { trigger: "#gal", start: "top 88%", once: true } });
      gsap.from("#comanda .side", { y: 30, opacity: 0, duration: 0.8, ease: "power3.out", scrollTrigger: { trigger: "#comanda", start: "top 75%", once: true } });

      /* background beams: slide in, hold, slide out while each section scrolls past */
      gsap.utils.toArray<HTMLElement>(".site .band, footer.band").forEach((band) => {
        const tl = gsap.timeline({ scrollTrigger: { trigger: band, start: "top bottom", end: "bottom top", scrub: 1.4 } });
        band.querySelectorAll<HTMLElement>(".beam").forEach((b, i) => {
          const r = +b.dataset.r!, d = +b.dataset.d!, o = +b.dataset.o!, v = b.classList.contains("v");
          const from = v ? { y: 120 * d, scaleY: 0.3 } : { x: 160 * d, scaleX: 0.35 };
          const mid = v ? { y: 0, scaleY: 1 } : { x: 0, scaleX: 1 };
          const to = v ? { y: -120 * d, scaleY: 0.5 } : { x: -160 * d, scaleX: 0.6 };
          gsap.set(b, { opacity: 0, rotation: r, ...from });
          tl.to(b, { opacity: o, ...mid, duration: 0.5, ease: "sine.out" }, i * 0.07).to(b, { opacity: 0, ...to, duration: 0.45, ease: "sine.in" }, 0.5 + i * 0.07);
        });
      });

      /* pause looping CSS animations while they are off screen */
      ([["#atelier", "#heroSlice"], ["#mq", "#mq"], ["footer", "footer svg.full"]] as const).forEach(([trigger, target]) =>
        ScrollTrigger.create({ trigger, start: "top bottom", end: "bottom top", onToggle: (s) => document.querySelector(target)?.classList.toggle("paused", !s.isActive) }),
      );
    });

    const refresh = () => ScrollTrigger.refresh();
    window.addEventListener("load", refresh);
    document.fonts?.ready.then(refresh);
    return () => {
      window.removeEventListener("load", refresh);
      ctx.revert();
    };
  }, []);

  return null;
}
