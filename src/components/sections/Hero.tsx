import Image from "next/image";
import { Beams } from "@/components/ui/Beams";
import { SplitWords } from "@/components/ui/SplitWords";
import { WoodTexture } from "@/components/ui/WoodTexture";

export function Hero() {
  return (
    <section className="band" id="atelier">
      <WoodTexture kind="slice" />
      <Beams seed={0} />
      <div className="hero">
        <div>
          <h1>
            <SplitWords text="Obiecte din lemn, lucrate de la schiță la ultimul detaliu" />
          </h1>
          <p className="lead">
            de.lemn este atelierul lui Markus din Jucu, județul Cluj. Tehnici tradiționale de prelucrare a lemnului, ajutate de
            precizia CNC, pentru piese decorative, practice și personalizate.
          </p>
          <div className="row">
            <a className="btn fill" href="#comanda">
              Cere o piesă personalizată
            </a>
            <a className="btn" href="#catalog">
              Vezi catalogul
            </a>
          </div>
          <div className="facts">
            <div>
              <b>Jucu, Cluj</b>atelier local
            </div>
            <div>
              <b>Manual + CNC</b>tradiție și precizie
            </div>
            <div>
              <b>Unicat</b>fiecare piesă, de un singur om
            </div>
          </div>
        </div>
        <div className="art">
          <div id="heroRot">
            <div className="disc spin" id="heroSlice">
              <Image src="/img/slice.jpg" alt="Felie de stejar cu inelele de creștere la vedere" width={900} height={900} sizes="(max-width: 800px) min(440px, 90vw), 45vw" priority />
            </div>
          </div>
          <div className="tag">
            <b>Creații cu suflet</b>Fiecare inel e un an. Fiecare piesă, o poveste.
          </div>
        </div>
      </div>
    </section>
  );
}
