"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { SHEET, layoutSheet, type TextItem } from "@/lib/drawing/layout";
import type { DrawingSpec, ViewName } from "@/lib/drawing/types";

type Props = { spec: DrawingSpec; name: string; material: string; finish: string };
type Box = { x: number; y: number; w: number; h: number };

const FULL: Box = { x: 0, y: 0, w: SHEET.w, h: SHEET.h };
const VIEW_BUTTONS: { key: "all" | ViewName; label: string }[] = [
  { key: "all", label: "Toată planșa" },
  { key: "front", label: "Față" },
  { key: "top", label: "Sus" },
  { key: "side", label: "Lateral" },
  { key: "bottom", label: "Jos" },
];

const INK = "#2B241F";
const DIM = "#7A5434";
const PAPER = "#F7F2E7";
const FONT = "Arial, Helvetica, sans-serif";

const fmtNumber = (mm: number, unit: "mm" | "cm") =>
  unit === "mm" ? String(Math.round(mm)) : (Math.round(mm) / 10).toLocaleString("ro-RO", { maximumFractionDigits: 1 });

/** Measured A3 sheet of a product: four views, dimensions, title block. Zoom, pan, print and download. */
export function TechnicalDrawing({ spec, name, material, finish }: Props) {
  const date = useMemo(() => new Date().toLocaleDateString("ro-RO", { day: "2-digit", month: "2-digit", year: "numeric" }), []);
  const sheet = useMemo(() => layoutSheet(spec, { name, material, finish, date }), [spec, name, material, finish, date]);

  const [focus, setFocus] = useState<"all" | ViewName>("all");
  const [box, setBox] = useState<Box>(FULL);
  const [dims, setDims] = useState(true);
  const [unit, setUnit] = useState<"mm" | "cm">("mm");
  const svgRef = useRef<SVGSVGElement>(null);
  const boxRef = useRef(box);
  useEffect(() => {
    boxRef.current = box;
  }, [box]);

  const fitTo = (key: "all" | ViewName) => {
    setFocus(key);
    if (key === "all") return setBox(FULL);
    const f = sheet.views.find((v) => v.name === key)!.frame;
    const pad = 6;
    const target = { x: f.x - pad, y: f.y - pad, w: f.w + 2 * pad, h: f.h + 2 * pad };
    // keep the sheet's proportions so nothing is stretched
    const ratio = SHEET.w / SHEET.h;
    if (target.w / target.h > ratio) {
      const h = target.w / ratio;
      setBox({ ...target, y: target.y - (h - target.h) / 2, h });
    } else {
      const w = target.h * ratio;
      setBox({ ...target, x: target.x - (w - target.w) / 2, w });
    }
  };

  /** Zoom by factor k around a point given in sheet coordinates. */
  const zoomAt = (k: number, cx?: number, cy?: number) =>
    setBox((b) => {
      const w = Math.min(SHEET.w * 1.2, Math.max(SHEET.w / 14, b.w * k));
      const h = w * (b.h / b.w);
      const px = cx ?? b.x + b.w / 2, py = cy ?? b.y + b.h / 2;
      return { x: px - (px - b.x) * (w / b.w), y: py - (py - b.y) * (h / b.h), w, h };
    });

  const toSheet = (clientX: number, clientY: number) => {
    const r = svgRef.current!.getBoundingClientRect();
    // preserveAspectRatio="xMidYMid meet": the drawn area may be letter-boxed inside the element
    const b = boxRef.current;
    const scale = Math.min(r.width / b.w, r.height / b.h);
    const ox = r.left + (r.width - b.w * scale) / 2, oy = r.top + (r.height - b.h * scale) / 2;
    return { x: b.x + (clientX - ox) / scale, y: b.y + (clientY - oy) / scale, scale };
  };

  // wheel zoom (needs a non-passive listener so the page does not scroll at the same time)
  useEffect(() => {
    const el = svgRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const p = toSheet(e.clientX, e.clientY);
      zoomAt(e.deltaY > 0 ? 1.15 : 1 / 1.15, p.x, p.y);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  // drag to pan, two fingers to pinch
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ dist: number } | null>(null);
  const onPointerDown = (e: React.PointerEvent) => {
    (e.target as Element).setPointerCapture?.(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      pinch.current = { dist: Math.hypot(a.x - b.x, a.y - b.y) };
    }
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const prev = pointers.current.get(e.pointerId);
    if (!prev) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2 && pinch.current) {
      const [a, b] = [...pointers.current.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      const mid = toSheet((a.x + b.x) / 2, (a.y + b.y) / 2);
      zoomAt(pinch.current.dist / dist, mid.x, mid.y);
      pinch.current.dist = dist;
      return;
    }
    const { scale } = toSheet(e.clientX, e.clientY);
    const dx = (e.clientX - prev.x) / scale, dy = (e.clientY - prev.y) / scale;
    setBox((bx) => ({ ...bx, x: bx.x - dx, y: bx.y - dy }));
  };
  const onPointerUp = (e: React.PointerEvent) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinch.current = null;
  };

  const text = (t: TextItem, key: string) => {
    let content = t.text;
    if (t.mm != null) content = `${t.prefix ?? ""}${fmtNumber(t.mm, unit)}`;
    if (t.group === "title" && t.text === "mm") content = unit;
    return (
      <text
        key={key}
        x={t.x}
        y={t.y}
        fontSize={t.size}
        textAnchor={t.anchor ?? "start"}
        transform={t.rotate ? `rotate(${t.rotate} ${t.x} ${t.y})` : undefined}
        fill={t.group === "dims" ? DIM : INK}
        fontWeight={t.group === "labels" ? 700 : 400}
      >
        {content}
      </text>
    );
  };

  /** The SVG as a standalone file: whole sheet, real paper size. */
  const standaloneSvg = () => {
    const clone = svgRef.current!.cloneNode(true) as SVGSVGElement;
    clone.setAttribute("viewBox", `0 0 ${SHEET.w} ${SHEET.h}`);
    clone.setAttribute("width", `${SHEET.w}mm`);
    clone.setAttribute("height", `${SHEET.h}mm`);
    clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    clone.removeAttribute("class");
    clone.removeAttribute("style");
    return new XMLSerializer().serializeToString(clone);
  };
  const fileName = `de-lemn-plan-${name.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;

  const downloadSvg = () => {
    const url = URL.createObjectURL(new Blob([standaloneSvg()], { type: "image/svg+xml" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: `${fileName}.svg` });
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const printPdf = () => {
    const w = window.open("", "_blank");
    if (!w) return;
    w.document.write(
      `<!doctype html><html lang="ro"><head><meta charset="utf-8"><title>${fileName}</title>` +
        `<style>@page{size:A4 landscape;margin:0}html,body{margin:0;height:100%}svg{width:100%;height:100%;display:block}</style></head>` +
        `<body>${standaloneSvg()}<script>window.onload=()=>{window.print()}</script></body></html>`,
    );
    w.document.close();
  };

  const s = sheet.size;
  const summary = `Plan tehnic, ${name}: lungime ${s.l} mm, adâncime ${s.d} mm, înălțime ${s.h} mm. Patru vederi (față, sus, lateral stânga, jos), scara ${sheet.scaleText}.`;

  return (
    <div className="td">
      <div className="td-bar" role="toolbar" aria-label="Plan 2D">
        <div className="seg" role="group" aria-label="Vedere">
          {VIEW_BUTTONS.map((b) => (
            <button key={b.key} type="button" aria-pressed={focus === b.key} onClick={() => fitTo(b.key)}>
              {b.label}
            </button>
          ))}
        </div>
        <div className="seg" role="group" aria-label="Zoom">
          <button type="button" aria-label="Mărește" onClick={() => zoomAt(1 / 1.3)}>
            +
          </button>
          <button type="button" aria-label="Micșorează" onClick={() => zoomAt(1.3)}>
            −
          </button>
          <button type="button" onClick={() => fitTo(focus)}>
            Încadrează
          </button>
        </div>
        <div className="seg" role="group" aria-label="Afișare">
          <button type="button" aria-pressed={dims} onClick={() => setDims((d) => !d)}>
            Cote
          </button>
          <button type="button" aria-pressed={unit === "mm"} onClick={() => setUnit("mm")}>
            mm
          </button>
          <button type="button" aria-pressed={unit === "cm"} onClick={() => setUnit("cm")}>
            cm
          </button>
        </div>
      </div>

      <div className="td-sheet">
        <svg
          ref={svgRef}
          viewBox={`${box.x} ${box.y} ${box.w} ${box.h}`}
          preserveAspectRatio="xMidYMid meet"
          role="img"
          aria-labelledby="tdTitle tdDesc"
          fontFamily={FONT}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onDoubleClick={() => fitTo(focus)}
        >
          <title id="tdTitle">{`Plan 2D: ${name}`}</title>
          <desc id="tdDesc">{summary}</desc>
          <rect x={0} y={0} width={SHEET.w} height={SHEET.h} fill={PAPER} />
          <rect x={SHEET.border} y={SHEET.border} width={SHEET.w - 2 * SHEET.border} height={SHEET.h - 2 * SHEET.border} fill="none" stroke={INK} strokeWidth={0.6} />

          {sheet.views.map((v) => (
            <g key={v.name}>
              {/* visible outlines, farthest part first: nearer parts cover what is behind them */}
              <g fill={PAPER} stroke={INK} strokeWidth={0.45} strokeLinejoin="round">
                {v.solids.map((d, i) => (
                  <path key={i} d={d} fillRule="evenodd" />
                ))}
              </g>
              {/* hidden edges: the same outlines, dashed; they only show where a nearer part covers them */}
              {v.showHidden && (
                <g fill="none" stroke={INK} strokeWidth={0.2} strokeDasharray="1.4 0.9">
                  {v.solids.map((d, i) => (
                    <path key={i} d={d} />
                  ))}
                </g>
              )}
              <g fill="none" stroke={INK} strokeWidth={0.45} strokeLinejoin="round">
                {v.lines.map((d, i) => (
                  <path key={i} d={d} />
                ))}
              </g>
              <g fill="none" stroke={INK} strokeWidth={0.2}>
                {v.thin.map((d, i) => (
                  <path key={i} d={d} />
                ))}
              </g>
              <g fill="none" stroke={DIM} strokeWidth={0.18} strokeDasharray="5 1 0.6 1">
                {v.centers.map((d, i) => (
                  <path key={i} d={d} />
                ))}
              </g>
              {dims && (
                <g>
                  {v.dims.map((d, i) => (
                    <g key={i}>
                      <path d={d.lines} fill="none" stroke={DIM} strokeWidth={0.18} />
                      <path d={d.arrows} fill={DIM} />
                      {text(d.text, `t${i}`)}
                    </g>
                  ))}
                  {v.notes.map((n, i) => (
                    <g key={`n${i}`}>
                      <path d={n.line} fill="none" stroke={DIM} strokeWidth={0.18} />
                      {text(n.text, `nt${i}`)}
                    </g>
                  ))}
                </g>
              )}
              {text(v.label, "label")}
            </g>
          ))}

          {sheet.iso && (
            <g>
              <g fill={PAPER} stroke={INK} strokeWidth={0.3} strokeLinejoin="round">
                {sheet.iso.faces.map((f, i) => (
                  <g key={i}>
                    <path d={f.d} />
                    {f.edges && <path d={f.edges} fill="none" />}
                  </g>
                ))}
              </g>
              <text x={sheet.iso.rect.x + sheet.iso.rect.w / 2} y={sheet.iso.rect.y + sheet.iso.rect.h + 2} fontSize={2.4} textAnchor="middle" fill={INK}>
                VEDERE IZOMETRICĂ
              </text>
            </g>
          )}

          <g>
            <path d={sheet.title.lines} fill={PAPER} stroke={INK} strokeWidth={0.4} />
            <path d={sheet.title.symbol} fill="none" stroke={INK} strokeWidth={0.25} />
            {sheet.title.texts.map((t, i) => text(t, `tb${i}`))}
          </g>
        </svg>
      </div>

      <div className="td-foot">
        <p className="sr-only">{summary}</p>
        <span>
          Scara {sheet.scaleText} · trage ca să muți, rotița sau două degete pentru zoom
        </span>
        <div className="td-dl">
          <button type="button" onClick={printPdf}>
            PDF / Printează
          </button>
          <button type="button" onClick={downloadSvg}>
            Descarcă SVG
          </button>
        </div>
      </div>
    </div>
  );
}
