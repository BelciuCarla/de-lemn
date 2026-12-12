import type { CSSProperties } from "react";

/** Small deterministic random generator, so server and browser draw the same beams. */
function seeded(seed: number) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

/**
 * Decorative wooden beams behind a section. Drawn on the server; SiteMotion
 * makes them slide in and out as the section scrolls past.
 */
export function Beams({ dark = false, seed }: { dark?: boolean; seed: number }) {
  const q = seeded(97 + seed * 31);
  const n = 5;
  const beams = Array.from({ length: n }, (_, i) => {
    const vertical = i === n - 1 && q() > 0.4;
    const t = q();
    const style: CSSProperties = vertical
      ? { left: `${(8 + q() * 80).toFixed(1)}%`, top: `${(-5 + q() * 30).toFixed(1)}%`, width: `${(12 + q() * 8).toFixed(0)}px`, height: `${(45 + q() * 45).toFixed(0)}%` }
      : { left: `${(-15 + q() * 70).toFixed(1)}%`, top: `${(4 + t * 88).toFixed(1)}%`, width: `${(28 + q() * 42).toFixed(0)}vw`, height: `${(10 + q() * 14).toFixed(0)}px` };
    const rot = ((q() - 0.5) * (vertical ? 6 : 14)).toFixed(1);
    const dir = q() > 0.5 ? 1 : -1;
    const opacity = ((dark ? 0.11 : 0.12) + q() * 0.06).toFixed(3);
    style.transform = `rotate(${((q() - 0.5) * 10).toFixed(1)}deg)`;
    return <i key={i} className={`beam${vertical ? " v" : ""}`} data-r={rot} data-d={dir} data-o={opacity} style={style} />;
  });
  return (
    <div className="beams" aria-hidden="true" style={{ "--bc": dark ? "#D1B997" : "#996D45" } as CSSProperties}>
      {beams}
    </div>
  );
}
