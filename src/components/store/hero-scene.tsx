import { StarfishArt, TopArt } from "@/components/store/art";

/**
 * La portada es una playa vista desde arriba, plana y gráfica: arena con el texto, la orilla
 * que va y viene, y el agua que se va poniendo más honda en bandas hasta llegar al turquesa
 * de la sección de categorías (el scroll te mete al mar). En la arena: sombrilla, toalla con
 * una bikini, estrella, caracol y un cangrejito que cruza. Los toques (HeroPointer) dejan
 * pisadas en la arena y ondas en el agua.
 */
const CONCHA = "#E8B9A0";
const LAGUNA_HONDA = "#2B6F7E";
const MAREA = "#1C3D63";
const ESPUMA = "#FAF9F3";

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
  { top: "14%", delay: "2s", duration: "21s", scale: 1 },
  { top: "34%", delay: "12s", duration: "26s", scale: 0.7 },
];

/** Sombrilla vista desde arriba: un círculo de gajos que gira despacito. */
function Umbrella() {
  const n = 8;
  const r = 48;
  const gajos = Array.from({ length: n }, (_, i) => {
    const a0 = (i / n) * Math.PI * 2;
    const a1 = ((i + 1) / n) * Math.PI * 2;
    return `M50 50 L${50 + r * Math.cos(a0)} ${50 + r * Math.sin(a0)} A${r} ${r} 0 0 1 ${50 + r * Math.cos(a1)} ${50 + r * Math.sin(a1)} Z`;
  });
  return (
    <svg viewBox="0 0 100 100" className="w-full overflow-visible" aria-hidden="true">
      <circle cx="54" cy="56" r="48" fill={MAREA} fillOpacity="0.12" />
      <g className="ib-umbrella-spin">
        {gajos.map((d, i) => (
          <path key={i} d={d} fill={i % 2 ? ESPUMA : LAGUNA_HONDA} stroke={MAREA} strokeWidth="1.2" strokeLinejoin="round" />
        ))}
        <circle cx="50" cy="50" r="4" fill={CONCHA} stroke={MAREA} strokeWidth="1.2" />
      </g>
    </svg>
  );
}

function Towel() {
  return (
    <svg viewBox="0 0 70 130" className="w-full" aria-hidden="true">
      <rect x="2" y="2" width="66" height="126" rx="4" fill={ESPUMA} stroke={MAREA} strokeWidth="1.3" />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <rect key={i} x="2.6" y={10 + i * 20} width="64.8" height="9" fill={CONCHA} />
      ))}
      <path d="M8 2 v-1 M18 2 v-1 M28 2 v-1 M38 2 v-1 M48 2 v-1 M58 2 v-1" stroke={MAREA} strokeWidth="1" strokeLinecap="round" />
    </svg>
  );
}

function Crab() {
  return (
    <svg viewBox="0 0 48 30" className="w-full overflow-visible" aria-hidden="true">
      <g className="ib-crab-legs" fill="none" stroke="#B07A5E" strokeWidth="1.6" strokeLinecap="round">
        <path d="M14 19 L6 23 M15 21 L8 27 M34 19 L42 23 M33 21 L40 27" />
      </g>
      <path d="M14 13 Q6 9 5 4 M34 13 Q42 9 43 4" fill="none" stroke="#B07A5E" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M2 4 Q5 -1 8 3 Q6 7 2 4 Z M46 4 Q43 -1 40 3 Q42 7 46 4 Z" fill={CONCHA} stroke="#B07A5E" strokeWidth="1.3" strokeLinejoin="round" />
      <ellipse cx="24" cy="17" rx="12" ry="7.5" fill={CONCHA} stroke="#B07A5E" strokeWidth="1.5" />
      <path d="M20 10 L19 6 M28 10 L29 6" stroke="#B07A5E" strokeWidth="1.4" strokeLinecap="round" />
      <circle cx="19" cy="5.5" r="1.6" fill={MAREA} />
      <circle cx="29" cy="5.5" r="1.6" fill={MAREA} />
    </svg>
  );
}

export function HeroScene() {
  return (
    <div className="ib-beach" aria-hidden="true">
      {/* Arena, con puntitos */}
      <div className="ib-sand absolute inset-0" />

      {/* Cositas en la arena */}
      <div data-depth style={depth(10)} className="absolute top-[30%] right-[30%] hidden w-[clamp(22px,2vw,30px)] text-[#C9A98A] md:block">
        <svg viewBox="0 0 24 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
          <path d="M12 18 Q2 14 3 6 Q8 1 12 3 Q16 1 21 6 Q22 14 12 18 Z M12 18 L7 6 M12 18 L12 3 M12 18 L17 6" />
        </svg>
      </div>
      <div data-depth style={depth(14)} className="ib-starfish-spot absolute">
        <StarfishArt className="ib-starfish w-full text-[#D79C7E]" />
      </div>

      {/* Toalla con la bikini y sombrilla */}
      <div className="ib-towel-spot absolute">
        <div data-depth style={depth(18)} className="relative">
          <div className="rotate-[-14deg]">
            <Towel />
            <div className="absolute inset-x-[12%] top-[30%]">
              <TopArt className="w-full text-laguna-honda" strokeWidth={2.4} />
            </div>
          </div>
          <div className="absolute top-[-62%] left-[-96%] w-[136%]">
            <Umbrella />
          </div>
        </div>
      </div>

      <div className="ib-crab-walk absolute w-[clamp(30px,3vw,44px)]">
        <div className="ib-crab-bob">
          <Crab />
        </div>
      </div>

      {/* Gaviotas */}
      {GULLS.map((g, i) => (
        <div key={i} className="absolute inset-x-0" style={{ top: g.top }}>
          <div className="ib-gull" style={{ animationDelay: g.delay, animationDuration: g.duration }}>
            <svg width={34 * g.scale} height={14 * g.scale} viewBox="0 0 34 14" className="overflow-visible">
              <path className="ib-gull-wings" d="M1 9 Q8 0 17 9 Q26 0 33 9" fill="none" stroke={MAREA} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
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
            {i === 0 && <Strip height={40} period={b.period} amp={b.amp} stroke={ESPUMA} strokeWidth={4} speed={b.speed} />}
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
