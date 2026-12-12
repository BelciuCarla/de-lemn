/** The client's existing logo idea: concentric tree rings + "de.lemn" wordmark. */

function rings(cx: number, cy: number, r: number, color: string) {
  return (
    <>
      {[0, 1, 2, 3, 4].map((i) => {
        const rr = r * (1 - i / 5);
        return (
          <ellipse key={i} cx={cx} cy={cy} rx={rr} ry={+(rr * 0.94).toFixed(1)} fill={i ? "none" : "#EDE3CF"} stroke={color} strokeWidth={i ? 1.1 : 1.6} />
        );
      })}
      <circle cx={cx} cy={cy} r={r * 0.08} fill={color} />
    </>
  );
}

/** Small round mark used in the header. */
export function LogoMark() {
  return (
    <svg viewBox="0 0 40 40" aria-hidden="true">
      <circle cx="20" cy="20" r="19" fill="#F4F0E6" stroke="#6b4a30" strokeWidth="1.2" />
      {rings(20, 20, 12, "#6b4a30")}
    </svg>
  );
}

/** Full circular badge used in the footer. */
export function LogoFull() {
  return (
    <svg viewBox="0 0 200 200" className="full" role="img" aria-label="Logo de.lemn, creații cu suflet">
      <circle cx="100" cy="100" r="98" fill="#F4F0E6" />
      <circle cx="100" cy="100" r="88" fill="none" stroke="#6b4a30" strokeWidth="1.6" />
      <g className="spin" style={{ transformBox: "fill-box", transformOrigin: "center" }}>
        {rings(100, 68, 17, "#6b4a30")}
      </g>
      <text x="100" y="124" textAnchor="middle" style={{ fontFamily: "var(--font-serif)" }} fontSize="38" fill="#5a4030">
        de.lemn
      </text>
      <text x="100" y="146" textAnchor="middle" style={{ fontFamily: "var(--font-sans)" }} fontSize="7.5" letterSpacing="2.2" fill="#6b4a30">
        — CREAȚII CU SUFLET —
      </text>
    </svg>
  );
}
