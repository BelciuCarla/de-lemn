import type { CSSProperties } from "react";

/** Small deterministic random generator, so server and browser draw the same beams. */
function seeded(seed: number) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

/**
 * Decorative timber beams behind a section, drawn as soft shadows (no colour): pairs of thick,
 * long square beams lying side by side, like sawn lumber on a workshop floor. Drawn on the server;
 * SiteMotion moves them slowly (parallax and a slight turn) while the section scrolls past.
 */
export function Beams({ dark = false, seed }: { dark?: boolean; seed: number }) {
  const q = seeded(97 + seed * 31);
  const pairs = Array.from({ length: 2 }, (_, i) => {
    const thick = Math.round(54 + q() * 40); // px
    const long = Math.round(48 + q() * 30); // vw
    const angle = ((q() - 0.5) * 18).toFixed(1); // deg
    // One pair in the upper half, one in the lower half, on alternating sides.
    const leftSide = (i + seed) % 2 === 0;
    const style: CSSProperties & Record<"--t", string> = {
      top: `${(i === 0 ? 4 + q() * 26 : 52 + q() * 30).toFixed(1)}%`,
      left: leftSide ? `${(-22 + q() * 14).toFixed(1)}%` : `${(46 + q() * 14).toFixed(1)}%`,
      width: `${long}vw`,
      transform: `rotate(${angle}deg)`,
      "--t": `${thick}px`,
    };
    const dir = q() > 0.5 ? 1 : -1;
    return (
      <div key={i} className="beam-pair" data-d={dir} style={style}>
        <i className="beam" />
        <i className="beam b2" />
      </div>
    );
  });
  return (
    <div className={`beams${dark ? " dark" : ""}`} aria-hidden="true">
      {pairs}
    </div>
  );
}
