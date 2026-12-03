/**
 * La playa dentro del arco de la portada: sol que sale (y se pone al scrollear), mar con
 * olitas, gaviotas que cruzan y destellos. Todo en línea, con los colores de la marca.
 */
const CONCHA = "#E8B9A0";
const LAGUNA = "#3F94A6";
const MAREA = "#1C3D63";
const HORIZON = 398;

function seaLine(y: number, amp: number) {
  let d = `M0 ${y}`;
  for (let x = 0; x < 600; x += 50) d += ` Q${x + 25} ${y - amp} ${x + 50} ${y}`;
  return d;
}

const RAYS = Array.from({ length: 12 }, (_, i) => {
  const a = (i / 12) * Math.PI * 2;
  const [c, s] = [Math.cos(a), Math.sin(a)];
  return { x1: 200 + c * 74, y1: 345 + s * 74, x2: 200 + c * 86, y2: 345 + s * 86 };
});

const SPARKLES = [
  { x: 104, y: 172, delay: "0s", color: LAGUNA, s: 1 },
  { x: 302, y: 146, delay: "1.1s", color: CONCHA, s: 1.2 },
  { x: 296, y: 292, delay: "2.3s", color: LAGUNA, s: 0.8 },
  { x: 86, y: 300, delay: "1.7s", color: CONCHA, s: 0.9 },
];

const GULLS = [
  { y: 0, delay: "1.5s", duration: "17s", scale: 1 },
  { y: 26, delay: "9s", duration: "21s", scale: 0.7 },
];

export function HeroScene() {
  return (
    <svg className="ib-hero-scene" viewBox="0 0 400 500" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      {/* Sol: sale al cargar; con el scroll se pone en el mar */}
      <g className="ib-sun-set">
        <g className="ib-sun-rise">
          <g className="ib-sun-rays" stroke={CONCHA} strokeWidth="1.6" strokeLinecap="round">
            {RAYS.map((r, i) => (
              <line key={i} {...r} />
            ))}
          </g>
          <circle cx="200" cy="345" r="62" fill={CONCHA} fillOpacity="0.32" stroke={CONCHA} strokeWidth="1.6" />
        </g>
      </g>

      {/* Mar */}
      <rect x="0" y={HORIZON} width="400" height={500 - HORIZON} fill="#CFE4E6" fillOpacity="0.75" />
      <g fill="none" stroke={LAGUNA} strokeLinecap="round">
        <path className="ib-sea-line" d={seaLine(HORIZON, 6)} strokeWidth="1.4" style={{ animationDuration: "8s" }} />
        <path className="ib-sea-line" d={seaLine(HORIZON + 26, 5)} strokeWidth="1.2" strokeOpacity="0.6" style={{ animationDuration: "12s" }} />
        <path className="ib-sea-line" d={seaLine(HORIZON + 54, 4)} strokeWidth="1" strokeOpacity="0.4" style={{ animationDuration: "17s" }} />
      </g>

      {/* Gaviotas */}
      {GULLS.map((g, i) => (
        <g key={i} transform={`translate(0 ${96 + g.y})`}>
          <g className="ib-gull" style={{ animationDelay: g.delay, animationDuration: g.duration }}>
            <g transform={`scale(${g.scale})`}>
              <path className="ib-gull-wings" d="M0 0 Q6 -7 12 0 Q18 -7 24 0" fill="none" stroke={MAREA} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </g>
          </g>
        </g>
      ))}

      {/* Destellos */}
      {SPARKLES.map((s, i) => (
        <g key={i} transform={`translate(${s.x} ${s.y}) scale(${s.s})`}>
          <path className="ib-sparkle" d="M0 -8 Q1.2 -1.2 8 0 Q1.2 1.2 0 8 Q-1.2 1.2 -8 0 Q-1.2 -1.2 0 -8 Z" fill={s.color} style={{ animationDelay: s.delay }} />
        </g>
      ))}
    </svg>
  );
}

/** Subrayado ondulado que se dibuja debajo de la palabra destacada del título. */
export function Scribble() {
  return (
    <svg className="ib-scribble" viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true">
      <path d="M2 6 Q9 1 16 6 T30 6 T44 6 T58 6 T72 6 T86 6 T98 5" pathLength={1} fill="none" stroke={LAGUNA} strokeWidth="2.2" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
