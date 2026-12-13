import Image from "next/image";
import { Beams } from "@/components/ui/Beams";
import { SplitWords } from "@/components/ui/SplitWords";
import { WoodTexture } from "@/components/ui/WoodTexture";

const STEPS = [
  { title: "Schiță", text: "Ideea ta, pe hârtie, cu dimensiuni și detalii.", icon: "M10 36L36 10l6 6-26 26H10z M30 16l6 6" },
  { title: "Proiectare și CNC", text: "Desenul devine fișier, iar CNC-ul taie precis.", icon: "M8 40h32M14 40V20h20v20M20 8v12M28 8v12M18 30h12" },
  { title: "Finisare manuală", text: "Șlefuit, uleiat și verificat de mână.", icon: "M10 30c6-14 22-14 28 0M14 30h20v8H14z" },
  { title: "La tine acasă", text: "Ambalat cu grijă, gata să-și găsească locul.", icon: "M8 22L24 10l16 12v18H8z M20 40V28h8v12" },
];

/** The workshop's story and how a piece is made. Every product page now shows its own plan and 3D model. */
export function Story() {
  return (
    <section className="band oak story" id="poveste">
      <WoodTexture kind="pine" />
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
      </div>
    </section>
  );
}
