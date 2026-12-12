"use client";

import Image from "next/image";
import { useState, type CSSProperties } from "react";
import { Beams } from "@/components/ui/Beams";
import { SplitWords } from "@/components/ui/SplitWords";
import { Viewer3D } from "@/components/ui/Viewer3D";

const STEPS = [
  { title: "Schiță", text: "Ideea ta, pe hârtie, cu dimensiuni și detalii.", icon: "M10 36L36 10l6 6-26 26H10z M30 16l6 6" },
  { title: "Proiectare și CNC", text: "Desenul devine fișier, iar CNC-ul taie precis.", icon: "M8 40h32M14 40V20h20v20M20 8v12M28 8v12M18 30h12" },
  { title: "Finisare manuală", text: "Șlefuit, uleiat și verificat de mână.", icon: "M10 30c6-14 22-14 28 0M14 30h20v8H14z" },
  { title: "La tine acasă", text: "Ambalat cu grijă, gata să-și găsească locul.", icon: "M8 22L24 10l16 12v18H8z M20 40V28h8v12" },
];

/** Drag the handle (or click anywhere) to compare the pencil sketch with the finished piece. */
function SketchCompare() {
  const [pos, setPos] = useState(50);
  return (
    <div className="ba" id="ba" style={{ "--p": `${pos}%` } as CSSProperties}>
      <Image src="/img/stand.jpg" alt="Noptieră din stejar cu sertar și panou cu lamele" width={1000} height={672} />
      <div className="sk">
        <Image src="/img/stand_sketch.jpg" alt="" width={1000} height={672} />
        <svg viewBox="0 0 1000 672" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <g fill="none" stroke="#996D45" strokeWidth="2">
            <path d="M300 548H696M300 538v20M696 538v20M736 215V640M726 215h20M726 640h20" />
          </g>
          <g fontFamily="var(--font-sans)" fontSize="22" fontWeight="700" fill="#996D45">
            <text x="498" y="580" textAnchor="middle">
              60 cm
            </text>
            <text x="752" y="436">
              55 cm
            </text>
          </g>
        </svg>
      </div>
      <span className="lb" style={{ left: 14 }}>
        Schiță
      </span>
      <span className="lb" style={{ right: 14 }}>
        Piesa finită
      </span>
      <div className="cap">
        <b>Noptieră, stejar</b>sertar + panou cu lamele
      </div>
      <input type="range" min={0} max={100} value={pos} onChange={(e) => setPos(+e.target.value)} aria-label="Compară schița cu piesa finită" />
      <div className="hd" />
    </div>
  );
}

export function Story() {
  const [mode3d, setMode3d] = useState(false);
  return (
    <section className="band oak story" id="poveste">
      <Beams seed={2} />
      <div className="wrap two">
        <div>
          <h2>
            <SplitWords text="Povestea atelierului" />
          </h2>
          <p>
            de.lemn a pornit din pasiunea lui Markus pentru lemn, creativitate și lucrul manual. Totul a început de la logo-ul cu felia
            de lemn și inelele ei, iar de acolo a crescut atelierul: mese din stejar masiv, iesle de Crăciun, inele strunjite, tablouri CNC.
          </p>
          <p>Fiecare produs e făcut independent, de la prima schiță până la ultimul detaliu, cu accent pe autenticitate și atenție la detalii.</p>
        </div>
        <div className="ph">
          <Image src="/img/workshop.jpg" alt="Banc de lucru cu rindele, dălți, așchii și o schiță pe hârtie" width={1000} height={672} />
        </div>
      </div>
      <div className="wrap">
        <ol className="steps" id="steps">
          {STEPS.map((s) => (
            <li key={s.title}>
              <svg viewBox="0 0 48 48" aria-hidden="true">
                <path d={s.icon} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round" />
              </svg>
              <b>{s.title}</b>
              <span>{s.text}</span>
            </li>
          ))}
        </ol>

        <h3 style={{ marginTop: 48 }}>Din schiță, în piesă</h3>
        <div className="vt" role="group" aria-label="Mod de vizualizare">
          <button type="button" aria-pressed={!mode3d} onClick={() => setMode3d(false)}>
            Schiță → piesă
          </button>
          <button type="button" aria-pressed={mode3d} onClick={() => setMode3d(true)}>
            Rotește în 3D
          </button>
        </div>
        <p>
          {mode3d
            ? "Rotește noptiera în orice direcție ca să vezi spatele, lateralele și dedesubtul."
            : "Trage de mâner sau apasă pe imagine: desenul devine noptiera finită."}
        </p>
        {mode3d ? <Viewer3D model="stand" label="Noptieră cu lamele" className="big" inline /> : <SketchCompare />}
      </div>
    </section>
  );
}
