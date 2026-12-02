import type { ProductKind } from "@/server/db/enums";

/** Ilustraciones de línea en el estilo del logo: reemplazan a las fotos mientras no las haya. */

type ArtProps = { className?: string; color?: string; draw?: boolean; strokeWidth?: number };

const cls = (draw?: boolean, className?: string) => [draw ? "ib-draw" : "", className ?? ""].join(" ").trim();

export function TopArt({ className, color = "currentColor", draw, strokeWidth = 1.3 }: ArtProps) {
  return (
    <svg viewBox="0 0 160 70" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={cls(draw, className)}>
      <path d="M56 14 C50 30 40 48 34 62 Q56 68 78 58 C70 44 62 28 56 14 Z" />
      <path d="M104 14 C110 30 120 48 126 62 Q104 68 82 58 C90 44 98 28 104 14 Z" />
      <path d="M78 58 Q80 54 82 58" />
      <path d="M56 14 C58 6 64 2 70 2" />
      <path d="M104 14 C102 6 96 2 90 2" />
      <path d="M34 62 C22 64 12 62 4 58" />
      <path d="M126 62 C138 64 148 62 156 58" />
    </svg>
  );
}

export function BottomArt({ className, color = "currentColor", draw, strokeWidth = 1.3 }: ArtProps) {
  return (
    <svg viewBox="0 0 160 90" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={cls(draw, className)}>
      <path d="M20 20 Q80 30 140 20 L132 32 C112 42 96 60 88 82 Q80 86 72 82 C64 60 48 42 28 32 Z" />
      <path d="M20 20 L8 12 M20 20 L6 26 M140 20 L152 12 M140 20 L154 26" />
    </svg>
  );
}

export function OnePieceArt({ className, color = "currentColor", draw, strokeWidth = 1.3 }: ArtProps) {
  return (
    <svg viewBox="0 0 120 160" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={cls(draw, className)}>
      <path d="M40 8 C38 30 30 44 28 60 C26 80 34 96 30 116 Q60 124 90 116 C86 96 94 80 92 60 C90 44 82 30 80 8" />
      <path d="M40 8 Q60 40 80 8" />
      <path d="M30 116 Q46 128 60 150 Q74 128 90 116" />
    </svg>
  );
}

export function StarfishArt({ className, color = "currentColor" }: ArtProps) {
  return (
    <svg viewBox="0 0 100 100" fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" aria-hidden="true" className={className}>
      <path d="M50 6 C54 30 58 36 94 38 C66 52 64 58 76 92 C56 70 46 70 24 92 C34 60 32 52 6 38 C40 36 46 30 50 6 Z" />
      <circle cx="50" cy="48" r="1.6" fill={color} />
    </svg>
  );
}

export function KindArt({ kind, ...props }: ArtProps & { kind: ProductKind }) {
  if (kind === "BOTTOM") return <BottomArt {...props} />;
  if (kind === "ONE_PIECE") return <OnePieceArt {...props} />;
  return <TopArt {...props} />;
}

const TONES = [
  { bg: "radial-gradient(circle at 50% 38%, #FBF7EE, #EFE7D8)", line: "#3F94A6" },
  { bg: "radial-gradient(circle at 50% 38%, #E3EEF0, #CFE4E6)", line: "#1C3D63" },
  { bg: "radial-gradient(circle at 50% 38%, #FBF7EE, #E9DFCF)", line: "#2B6F7E" },
  { bg: "radial-gradient(circle at 50% 38%, #F6EEE8, #EBD6C8)", line: "#B07A5E" },
];

/** Placeholder con la proporción correcta: cuando haya fotos, se reemplaza sin mover el layout. */
export function ProductPlaceholder({
  kind,
  seed = 0,
  draw = false,
  className = "",
}: {
  kind: ProductKind;
  seed?: number;
  draw?: boolean;
  className?: string;
}) {
  const tone = TONES[Math.abs(seed) % TONES.length]!;
  return (
    <div className={`flex h-full w-full items-center justify-center ${className}`} style={{ background: tone.bg }}>
      <KindArt kind={kind} color={tone.line} draw={draw} className={kind === "ONE_PIECE" ? "w-[34%]" : "w-[58%]"} />
    </div>
  );
}

/** Ola que deriva lento: con relleno separa secciones, sin relleno es una línea decorativa. */
export function Wave({
  fill,
  stroke,
  height = 40,
  className = "",
  flip = false,
}: {
  fill?: string;
  stroke?: string;
  height?: number;
  className?: string;
  flip?: boolean;
}) {
  const mid = height / 2;
  let d = fill ? `M0 ${height} L0 ${mid}` : `M0 ${mid}`;
  for (let x = 0; x < 2880; x += 240) d += ` Q${x + 60} ${fill ? 0 : 2} ${x + 120} ${mid} T${x + 240} ${mid}`;
  if (fill) d += ` L2880 ${height} Z`;
  return (
    <div aria-hidden="true" className={`relative overflow-hidden ${className}`} style={{ height, transform: flip ? "scaleY(-1)" : undefined }}>
      <svg className="ib-wave absolute top-0 left-0" width="2880" height={height} viewBox={`0 0 2880 ${height}`} fill="none">
        <path d={d} fill={fill ?? "none"} stroke={stroke ?? "none"} strokeWidth="1.2" />
      </svg>
    </div>
  );
}

const BUBBLES = [
  { left: "5%", size: 14, delay: 0, duration: 16 },
  { left: "18%", size: 8, delay: 3, duration: 12 },
  { left: "33%", size: 20, delay: 7, duration: 16 },
  { left: "52%", size: 10, delay: 1.5, duration: 13 },
  { left: "67%", size: 16, delay: 9, duration: 16 },
  { left: "80%", size: 7, delay: 5, duration: 11 },
  { left: "92%", size: 12, delay: 11, duration: 16 },
];

/** Burbujas que suben por el fondo de las secciones laguna. */
export function Bubbles() {
  return (
    <div className="ib-bubbles" aria-hidden="true">
      {BUBBLES.map((b) => (
        <span
          key={b.left}
          style={{ left: b.left, width: b.size, height: b.size, animationDelay: `${b.delay}s`, animationDuration: `${b.duration}s` }}
        />
      ))}
    </div>
  );
}
