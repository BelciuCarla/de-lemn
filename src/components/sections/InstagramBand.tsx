import { Beams } from "@/components/ui/Beams";
import { SplitWords } from "@/components/ui/SplitWords";
import { INSTAGRAM_URL } from "@/lib/site";

export function InstagramBand() {
  return (
    <section className="band ig">
      <Beams dark seed={8} />
      <div className="wrap">
        <div>
          <h2 style={{ marginBottom: 6 }}>
            <SplitWords text="Procesul, pas cu pas, pe Instagram" />
          </h2>
          <p>Reels din atelier: de la placa brută la piesa finită.</p>
        </div>
        <a className="btn" href={INSTAGRAM_URL}>
          Urmărește @de.lemn
        </a>
      </div>
    </section>
  );
}
