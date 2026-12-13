import Link from "next/link";
import { Beams } from "@/components/ui/Beams";
import { WoodTexture } from "@/components/ui/WoodTexture";
import { INSTAGRAM_URL } from "@/lib/site";
import { LogoFull } from "./Logo";

export function Footer({ base = "" }: { base?: string }) {
  return (
    <footer className="band">
      <WoodTexture kind="walnut" />
      <Beams dark seed={12} />
      <div className="wrap">
        <LogoFull />
        <div>
          <h3>de.lemn</h3>
          <p>Atelier independent de prelucrare a lemnului, Jucu, județul Cluj. Creații cu suflet, de la schiță la ultimul detaliu.</p>
        </div>
        <div>
          <p>
            Instagram: <a href={INSTAGRAM_URL}>@de.lemn</a>
          </p>
          <p>
            <a href={`${base}#comanda`}>Comandă unicat</a> · <a href={`${base}#urmarire`}>Urmărire comandă</a> · <Link href="/admin">Panou atelier</Link>
          </p>
        </div>
      </div>
    </footer>
  );
}
