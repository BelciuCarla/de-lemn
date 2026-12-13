"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useSite } from "@/components/providers/SiteProvider";
import { Beams } from "@/components/ui/Beams";
import { SplitWords } from "@/components/ui/SplitWords";
import { ENGRAVE_OBJECTS, FONTS, MAX_TEXT, SIZES, SPOT, WOODS, engraveFontSize, type EngraveObject, type FontId, type SizeId, type WoodId } from "@/lib/engraving";

const reducedMotion = () => typeof window !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

export function Engraving() {
  const { requestOrder } = useSite();
  const [object, setObject] = useState<EngraveObject>("board");
  const [text, setText] = useState("Acasă");
  const [font, setFont] = useState<FontId>("vibes");
  const [size, setSize] = useState<SizeId>("Medie");
  const [wood, setWood] = useState<WoodId>("Stejar");
  const svgRef = useRef<SVGSVGElement>(null);
  const sectionRef = useRef<HTMLElement>(null);

  const spot = SPOT[object];
  const f = FONTS.find((x) => x.id === font)!;
  const t = text.trim();
  const fontSize = engraveFontSize(object, t, font, size);

  /** "Laser" animation: the text is revealed left to right behind a glowing dot. */
  const engrave = useCallback(() => {
    const svg = svgRef.current;
    const el = svg?.querySelector("text");
    if (!svg || !el || reducedMotion()) return;
    const b = el.getBBox();
    if (!b.width) return;
    svg.querySelectorAll("circle").forEach((c) => {
      gsap.killTweensOf(c);
      c.remove();
    });
    const dot = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    dot.setAttribute("r", "9");
    dot.setAttribute("fill", "#ffb15c");
    dot.setAttribute("cx", String(b.x));
    dot.setAttribute("cy", String(b.y + b.height / 2));
    svg.appendChild(dot);
    const p = { x: b.x };
    gsap.fromTo(el, { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: 1.2, ease: "none" });
    gsap.to(p, {
      x: b.x + b.width,
      duration: 1.2,
      ease: "none",
      onUpdate: () => dot.setAttribute("cx", p.x.toFixed(1)),
      onComplete: () => gsap.to(dot, { opacity: 0, duration: 0.3, onComplete: () => dot.remove() }),
    });
  }, []);

  // Engrave once when the section first scrolls into view.
  useEffect(() => {
    if (reducedMotion()) return;
    gsap.registerPlugin(ScrollTrigger);
    const st = ScrollTrigger.create({ trigger: sectionRef.current, start: "top 60%", once: true, onEnter: engrave });
    return () => st.kill();
  }, [engrave]);

  // Re-engrave after a choice changes (after React has drawn the new text).
  const [pending, setPending] = useState(0);
  useEffect(() => {
    if (pending) engrave();
  }, [pending, engrave]);
  const choose = <T,>(set: (v: T) => void) => (v: T) => {
    set(v);
    setPending((n) => n + 1);
  };

  const sendToOrder = () => {
    const obj = ENGRAVE_OBJECTS.find((o) => o.value === object)!;
    requestOrder(obj.label, `Gravură: „${t || "fără text"}”, scris ${f.label.toLowerCase()}, mărime ${size.toLowerCase()}. Esență: ${wood.toLowerCase()}.`);
  };

  return (
    <section className="band forest" id="gravura" ref={sectionRef}>
      <Beams dark seed={4} />
      <div className="wrap">
        <h2>
          <SplitWords text="Vezi gravura înainte să comanzi" />
        </h2>
        <p className="lead">Alege obiectul și scrie textul. Previzualizarea e orientativă; Markus confirmă detaliile cu tine.</p>
        <div className="cfg">
          <div className="pv">
            {/* eslint-disable-next-line @next/next/no-img-element -- swapped instantly with the object choice */}
            <img src={`/img/${object}.jpg`} alt={`Previzualizare: ${ENGRAVE_OBJECTS.find((o) => o.value === object)!.label}`} width={1000} height={753} loading="lazy" decoding="async" />
            <svg ref={svgRef} viewBox="0 0 1168 880" role="img" aria-label="Textul gravat pe obiect">
              {t && (
                <text
                  x={spot.x}
                  y={spot.y}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  style={{ fontFamily: f.css }}
                  fontSize={fontSize}
                  fontWeight={f.weight}
                  fill={spot.fill}
                  fillOpacity={spot.op}
                >
                  {t}
                </text>
              )}
            </svg>
          </div>

          <div className="ctl">
            <div>
              <label htmlFor="c-obj">Obiect</label>
              <select id="c-obj" value={object} onChange={(e) => choose(setObject)(e.target.value as EngraveObject)}>
                {ENGRAVE_OBJECTS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="c-txt">
                Text gravat <span className="cnt">{text.length}/{MAX_TEXT}</span>
              </label>
              <input id="c-txt" maxLength={MAX_TEXT} value={text} onChange={(e) => setText(e.target.value)} onBlur={() => setPending((n) => n + 1)} />
            </div>

            <fieldset>
              <legend>Scris</legend>
              <div className="opts fonts">
                {FONTS.map((x) => (
                  <label key={x.id}>
                    <input type="radio" name="font" value={x.id} checked={font === x.id} onChange={() => choose(setFont)(x.id)} />
                    <span className="s" style={{ fontFamily: x.css, fontWeight: x.weight }}>
                      {t || "Aa"}
                    </span>
                    <small>{x.label}</small>
                  </label>
                ))}
              </div>
            </fieldset>

            <fieldset>
              <legend>Mărimea textului</legend>
              <div className="opts sizes">
                {SIZES.map((x) => (
                  <label key={x.id}>
                    <input type="radio" name="size" value={x.id} checked={size === x.id} onChange={() => choose(setSize)(x.id)} />
                    <span className="a" style={{ fontSize: x.preview }}>
                      A
                    </span>
                    <small>{x.id}</small>
                  </label>
                ))}
              </div>
            </fieldset>

            <fieldset>
              <legend>Esența dorită</legend>
              <div className="opts woods">
                {WOODS.map((x) => (
                  <label key={x.id}>
                    <input type="radio" name="wood" value={x.id} checked={wood === x.id} onChange={() => setWood(x.id)} />
                    <i style={{ background: x.swatch }} />
                    <span>{x.id}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <div>
              <button className="btn fill" type="button" onClick={sendToOrder}>
                Trimite configurația în comandă
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
