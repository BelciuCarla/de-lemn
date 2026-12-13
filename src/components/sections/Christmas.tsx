"use client";

import Image from "next/image";
import { useSite } from "@/components/providers/SiteProvider";
import { Beams } from "@/components/ui/Beams";
import { SplitWords } from "@/components/ui/SplitWords";
import { WoodTexture } from "@/components/ui/WoodTexture";
import { INSTAGRAM_URL } from "@/lib/site";

export function Christmas() {
  const { requestOrder } = useSite();
  return (
    <section className="band xmas" id="craciun">
      <WoodTexture kind="walnut" />
      <Beams dark seed={1} />
      <div className="wrap">
        <div className="ph">
          <Image src="/img/iesle.jpg" alt="Iesle din lemn: staul cu stea și siluete, luminate de o instalație caldă" width={1600} height={1069} sizes="(max-width: 860px) 100vw, 50vw" />
        </div>
        <div>
          <span className="kick">Noutate în atelier</span>
          <h2>
            <SplitWords text="Ieslea din lemn, pentru Crăciunul de acasă" />
          </h2>
          <p>
            Siluete simple, tăiate din lemn masiv și șlefuite de mână: staulul cu steaua, Sfânta Familie, magii, îngerul și cămila.
            Arată cel mai bine cu o instalație caldă în spate și rămâne în familie ani la rând.
          </p>
          <div className="row">
            <button type="button" className="btn fill" onClick={() => requestOrder("Iesle din lemn", "Aș vrea o iesle din lemn. Dimensiune și număr de figurine: ")}>
              Comandă o iesle
            </button>
            <a className="btn" href={INSTAGRAM_URL}>
              Vezi-o pe Instagram
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
