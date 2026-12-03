import { TopArt } from "@/components/store/art";

/**
 * La portada es una playa vista desde arriba, dibujada a mano: arena con el texto, la orilla
 * que va y viene, y el agua que se va poniendo más honda en bandas hasta llegar al turquesa
 * de la sección de categorías (el scroll te mete al mar). En la arena: sombrilla, toalla con
 * una bikini, estrella, caracol y un cangrejito que cruza. Los toques (HeroPointer) dejan
 * pisadas en la arena y ondas en el agua.
 */
const CONCHA = "#E8B9A0";
const LAGUNA_HONDA = "#2B6F7E";
const MAREA = "#1C3D63";
/** Blanco espuma, frío y con un toque de turquesa (no crema). */
const BLANCO = "#F4FAF9";

/** Cuánto se mueve una capa con el mouse (px por mitad de pantalla). */
const depth = (d: number) => ({ "--d": d }) as React.CSSProperties;

const STRIP_W = 2880;

/** Línea de olas que se repite cada `period` px; `fill` rellena por debajo de la cresta. */
function wavePath(h: number, period: number, amp: number, fill: boolean) {
  const mid = h / 2;
  let d = fill ? `M0 ${h} L0 ${mid}` : `M0 ${mid}`;
  for (let x = 0; x < STRIP_W + period; x += period) d += ` Q${x + period / 4} ${mid - amp} ${x + period / 2} ${mid} T${x + period} ${mid}`;
  if (fill) d += ` L${STRIP_W + period} ${h} Z`;
  return d;
}

function Strip({
  height,
  period,
  amp,
  fill,
  stroke,
  strokeWidth = 1.2,
  speed,
  reverse,
}: {
  height: number;
  period: number;
  amp: number;
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  /** Segundos que tarda en avanzar un período. */
  speed: number;
  reverse?: boolean;
}) {
  return (
    <div className="absolute inset-x-0 top-0 overflow-hidden" style={{ height, marginTop: -height / 2 }}>
      <svg
        className="ib-strip"
        style={{ "--p": period, animationDuration: `${speed}s`, animationDirection: reverse ? "reverse" : undefined } as React.CSSProperties}
        width={STRIP_W + period}
        height={height}
        viewBox={`0 0 ${STRIP_W + period} ${height}`}
      >
        <path d={wavePath(height, period, amp, !!fill)} fill={fill ?? "none"} stroke={stroke ?? "none"} strokeWidth={strokeWidth} strokeLinecap="round" />
      </svg>
    </div>
  );
}

/** Bandas de agua, de la orilla a lo hondo; la última es el color de "Categorías". */
const BANDS = [
  { top: "0%", color: "#CFE4E6", period: 260, amp: 9, speed: 18 },
  { top: "26%", color: "#A9D0D6", period: 340, amp: 10, speed: 24, reverse: true },
  { top: "50%", color: "#6FAAB6", period: 420, amp: 11, speed: 21 },
  { top: "74%", color: LAGUNA_HONDA, period: 520, amp: 12, speed: 27, reverse: true },
];

/** Rayitas de espuma sueltas en el agua. */
const DASHES = [
  { left: "12%", top: "16%", w: 34, delay: "0s" },
  { left: "47%", top: "10%", w: 22, delay: "1.4s" },
  { left: "78%", top: "20%", w: 40, delay: "0.7s" },
  { left: "28%", top: "40%", w: 26, delay: "2.2s" },
  { left: "64%", top: "38%", w: 32, delay: "1s" },
  { left: "8%", top: "62%", w: 22, delay: "2.8s" },
  { left: "86%", top: "60%", w: 28, delay: "1.9s" },
  { left: "40%", top: "84%", w: 30, delay: "0.4s" },
];

const GULLS = [
  { top: "14%", delay: "2s", duration: "21s", scale: 1, d: "M1 10 Q6 2 16 9 Q25 1 34 8" },
  { top: "34%", delay: "12s", duration: "26s", scale: 0.7, d: "M1 8 Q9 1 17 10 Q24 3 33 9" },
];

/**
 * Los dibujos van "impresos a mano": un filtro hace temblar los trazos (.ib-rough) y el color
 * va corrido del contorno, como en una impresión risográfica.
 */
function RoughFilters() {
  return (
    <svg width="0" height="0" className="absolute" aria-hidden="true">
      <filter id="ib-rough" x="-10%" y="-10%" width="120%" height="120%">
        <feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="2" seed="7" />
        <feDisplacementMap in="SourceGraphic" scale="3.2" />
      </filter>
      <filter id="ib-rough-sm" x="-10%" y="-10%" width="120%" height="120%">
        <feTurbulence type="fractalNoise" baseFrequency="0.09" numOctaves="2" seed="3" />
        <feDisplacementMap in="SourceGraphic" scale="1.8" />
      </filter>
    </svg>
  );
}

/** Sombrilla vista desde arriba: gajos desparejos, como recortados a mano. */
const CUTS = [0, 0.118, 0.26, 0.372, 0.5, 0.628, 0.744, 0.878];
const RADII = [48, 46.5, 49, 47, 48.5, 46, 49.5, 47.5];
function Umbrella() {
  const pt = (i: number) => {
    const a = CUTS[i % CUTS.length]! * Math.PI * 2;
    const r = RADII[i % RADII.length]!;
    return [50 + r * Math.cos(a), 50 + r * Math.sin(a)] as const;
  };
  const wedge = (i: number) => {
    const [x0, y0] = pt(i);
    const [x1, y1] = pt(i + 1);
    const a = ((CUTS[i]! + (CUTS[i + 1] ?? 1)) / 2) * Math.PI * 2;
    const r = 51;
    return `M50 50 L${x0} ${y0} Q${50 + r * Math.cos(a)} ${50 + r * Math.sin(a)} ${x1} ${y1} Z`;
  };
  return (
    <svg viewBox="0 0 100 100" className="w-full overflow-visible" aria-hidden="true">
      <ellipse cx="57" cy="60" rx="47" ry="44" fill={MAREA} fillOpacity="0.1" />
      <g className="ib-umbrella-spin">
        <circle cx="50" cy="50" r="48" fill={BLANCO} />
        <g transform="translate(1.8 1.2)">
          {CUTS.map((_, i) => (i % 2 ? null : <path key={i} d={wedge(i)} fill={LAGUNA_HONDA} />))}
        </g>
        <g fill="none" stroke={MAREA} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          {CUTS.map((_, i) => {
            const [x, y] = pt(i);
            return <path key={i} d={`M50.5 49.5 L${x} ${y}`} />;
          })}
          <path d={CUTS.map((_, i) => wedge(i).replace(/^M50 50 L/, i ? "M" : "M")).join(" ").replace(/ Z/g, "")} />
        </g>
        <circle cx="51" cy="49" r="3.6" fill={CONCHA} stroke={MAREA} strokeWidth="1.3" />
      </g>
    </svg>
  );
}

function Towel() {
  const edge = "M5 6 Q36 1 66 4 Q69 66 65 126 Q35 130 4 125 Q1 64 5 6 Z";
  const stripes = [
    { y: 13, h: 8 },
    { y: 31, h: 10 },
    { y: 52, h: 7 },
    { y: 69, h: 9 },
    { y: 90, h: 8 },
    { y: 108, h: 10 },
  ];
  return (
    <svg viewBox="0 0 70 132" className="w-full overflow-visible" aria-hidden="true">
      <path d={edge} fill={MAREA} fillOpacity="0.08" transform="translate(4 4)" />
      <path d={edge} fill={BLANCO} />
      <g fill={CONCHA} transform="translate(2.2 1.4)">
        {stripes.map((s, i) => (
          <path key={i} d={`M4 ${s.y} Q35 ${s.y - 2} 66 ${s.y + 1} L66 ${s.y + s.h + 1} Q35 ${s.y + s.h - 1} 4 ${s.y + s.h} Z`} />
        ))}
      </g>
      <path d={edge} fill="none" stroke={MAREA} strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M10 4 l-1 -4 M20 2.6 l0 -4 M31 2 l1 -4 M42 2.2 l0 -4 M53 2.8 l1 -4 M62 3.6 l0 -4 M10 127 l0 4 M21 128.4 l-1 4 M33 129 l0 4 M44 128.6 l1 4 M55 127.6 l0 4" stroke={MAREA} strokeWidth="1.1" strokeLinecap="round" />
    </svg>
  );
}

const CRAB_INK = "#9A5F45";
function Crab() {
  const body = "M12 18 Q11 10.5 24 10 Q37 10.5 36 17.5 Q35 25 24 25 Q13 24.5 12 18 Z";
  const claws = "M1.5 5 Q4 -1 8.5 3 Q7 8 1.5 5 Z M46.5 4 Q43.5 -1.5 39.5 3.5 Q41.5 7.5 46.5 4 Z";
  return (
    <svg viewBox="0 0 48 30" className="w-full overflow-visible" aria-hidden="true">
      <g fill={CONCHA} transform="translate(1.4 1)">
        <path d={body} />
        <path d={claws} />
      </g>
      <g className="ib-crab-legs" fill="none" stroke={CRAB_INK} strokeWidth="1.5" strokeLinecap="round">
        <path d="M14 19 Q9 20 6 24 M15.5 21.5 Q11 24 9 28 M34 19 Q39 20.5 42 23 M32.5 21.5 Q37 24 39 27.5" />
      </g>
      <g fill="none" stroke={CRAB_INK} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M14 13 Q7 10 5.5 5 M34 13 Q41 9.5 42.5 5" />
        <path d={body} />
        <path d={claws} />
        <path d="M20.5 10.5 L19.5 6.5 M27.5 10.5 L29 6.5" />
      </g>
      <circle cx="19.3" cy="5.6" r="1.7" fill={MAREA} />
      <circle cx="29.2" cy="5.4" r="1.5" fill={MAREA} />
    </svg>
  );
}

function Starfish() {
  const d = "M50 7 C54 31 59 36 93 39 C66 52 63 59 75 91 C56 71 46 70 25 92 C34 61 31 52 7 37 C40 36 46 30 50 7 Z";
  return (
    <svg viewBox="0 0 100 100" className="w-full overflow-visible" aria-hidden="true">
      <path d={d} fill={CONCHA} transform="translate(4 3)" />
      <path d={d} fill="none" stroke={CRAB_INK} strokeWidth="2.6" strokeLinejoin="round" />
      <path d="M50 24 l0 3 M66 42 l-2 1 M60 70 l-1 -2 M38 70 l1 -2 M33 43 l2 1" stroke={CRAB_INK} strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

function Shell() {
  const d = "M12 18.5 Q2.5 14.5 3.5 6.5 Q8 1.5 12 3.5 Q16.5 1 20.5 6 Q21.5 14 12 18.5 Z";
  return (
    <svg viewBox="0 0 24 20" className="w-full overflow-visible" aria-hidden="true">
      <path d={d} fill="#EBCDB2" transform="translate(1.2 0.8)" />
      <path d={`${d} M12 18.5 L7.5 6 M12 18.5 L12 3.5 M12 18.5 L16.5 6`} fill="none" stroke={CRAB_INK} strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Marquitas de viento en la arena, cada una distinta. */
const SAND_MARKS = [
  { left: "6%", top: "18%", w: 70, d: "M2 8 Q18 2 34 7 T68 5", r: -4 },
  { left: "44%", top: "9%", w: 52, d: "M2 6 Q14 1 27 6 T50 4", r: 6 },
  { left: "62%", top: "36%", w: 84, d: "M2 9 Q20 3 40 8 T82 6", r: -2 },
  { left: "23%", top: "52%", w: 46, d: "M2 6 Q12 2 23 6 T44 5", r: 8 },
  { left: "86%", top: "14%", w: 58, d: "M2 7 Q15 2 29 7 T56 5", r: -7 },
];

export function HeroScene() {
  return (
    <div className="ib-beach" aria-hidden="true">
      <RoughFilters />
      {/* Arena con grano y marcas de viento */}
      <div className="ib-sand absolute inset-0" />
      {SAND_MARKS.map((m, i) => (
        <svg key={i} className="ib-rough absolute hidden md:block" style={{ left: m.left, top: m.top, width: m.w, rotate: `${m.r}deg` }} viewBox={`0 0 ${m.w} 12`}>
          <path d={m.d} fill="none" stroke="#C9B08A" strokeOpacity="0.55" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      ))}

      {/* Cositas en la arena */}
      <div data-depth style={depth(10)} className="ib-rough-sm absolute top-[30%] right-[30%] hidden w-[clamp(22px,2vw,30px)] md:block">
        <Shell />
      </div>
      <div data-depth style={depth(14)} className="ib-starfish-spot ib-rough absolute">
        <div className="ib-starfish">
          <Starfish />
        </div>
      </div>

      {/* Toalla con la bikini y sombrilla */}
      <div className="ib-towel-spot absolute">
        <div data-depth style={depth(18)} className="ib-rough relative">
          <div className="rotate-[-14deg]">
            <Towel />
            <div className="absolute inset-x-[12%] top-[30%] rotate-[4deg]">
              <TopArt className="w-full text-laguna-honda" strokeWidth={2.4} />
            </div>
          </div>
          <div className="absolute top-[-62%] left-[-96%] w-[136%]">
            <Umbrella />
          </div>
        </div>
      </div>

      <div className="ib-crab-walk ib-rough-sm absolute w-[clamp(30px,3vw,44px)]">
        <div className="ib-crab-bob">
          <Crab />
        </div>
      </div>

      {/* Gaviotas */}
      {GULLS.map((g, i) => (
        <div key={i} className="absolute inset-x-0" style={{ top: g.top }}>
          <div className="ib-gull ib-rough-sm" style={{ animationDelay: g.delay, animationDuration: g.duration }}>
            <svg width={36 * g.scale} height={14 * g.scale} viewBox="0 0 36 14" className="overflow-visible">
              <path className="ib-gull-wings" d={g.d} fill="none" stroke={MAREA} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        </div>
      ))}

      {/* El agua: la orilla va y viene y se pone honda hasta el color de Categorías */}
      <div data-zone="sea" className="ib-sea absolute inset-x-0 bottom-0">
        <div className="ib-wet absolute inset-x-0 -top-[54px] h-[54px]" />
        {BANDS.map((b, i) => (
          <div key={i} className={`absolute inset-x-0 bottom-0 ${i === 0 ? "ib-swash" : ""}`} style={{ top: b.top, background: b.color }}>
            <Strip height={40} period={b.period} amp={b.amp} fill={b.color} speed={b.speed} reverse={b.reverse} />
            {i === 0 && <Strip height={40} period={b.period} amp={b.amp} stroke={BLANCO} strokeWidth={4} speed={b.speed} />}
          </div>
        ))}
        {DASHES.map((d, i) => (
          <span key={i} className="ib-dash" style={{ left: d.left, top: d.top, width: d.w, animationDelay: d.delay }} />
        ))}
      </div>

      {/* Acá caen las pisadas y ondas de los toques */}
      <div data-fx-layer className="absolute inset-0 overflow-hidden" />
    </div>
  );
}

/** Subrayado ondulado que se dibuja debajo de la palabra destacada del título. */
export function Scribble() {
  return (
    <svg className="ib-scribble" viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true">
      <path d="M2 6 Q9 1 16 6 T30 6 T44 6 T58 6 T72 6 T86 6 T98 5" pathLength={1} fill="none" stroke="#3F94A6" strokeWidth="2.2" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
