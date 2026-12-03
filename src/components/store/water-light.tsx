/**
 * Reflejos de agua, como la luz en el fondo de una pileta. Ruido SVG que se dibuja una
 * sola vez y después solo se desliza (barato para el celular). Decorativo.
 */
export function WaterLight({ tone, className = "" }: { tone: "light" | "deep"; className?: string }) {
  // "deep" (líneas blancas, para fondos turquesa) queda disponible pero hoy no se usa.
  const id = `ib-water-${tone}`;
  const rgb = tone === "deep" ? "1 1 1" : "0.81 0.89 0.9";
  const [r, g, b] = rgb.split(" ");
  return (
    <div className={`ib-water ib-water-${tone} ${className}`} aria-hidden="true">
      <svg width="0" height="0" className="absolute">
        <defs>
          <filter id={`${id}-a`} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
            <feTurbulence type="turbulence" baseFrequency="0.011 0.016" numOctaves={2} seed={4} />
            <feColorMatrix type="matrix" values={`0 0 0 0 ${r}  0 0 0 0 ${g}  0 0 0 0 ${b}  -5 0 0 0 1.05`} />
            <feGaussianBlur stdDeviation="0.8" />
          </filter>
          <filter id={`${id}-b`} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
            <feTurbulence type="turbulence" baseFrequency="0.014 0.01" numOctaves={2} seed={11} />
            <feColorMatrix type="matrix" values={`0 0 0 0 ${r}  0 0 0 0 ${g}  0 0 0 0 ${b}  -5 0 0 0 1`} />
            <feGaussianBlur stdDeviation="1" />
          </filter>
        </defs>
      </svg>
      <div className="ib-water-layer ib-water-a">
        <svg>
          <rect width="100%" height="100%" filter={`url(#${id}-a)`} />
        </svg>
      </div>
      <div className="ib-water-layer ib-water-b">
        <svg>
          <rect width="100%" height="100%" filter={`url(#${id}-b)`} />
        </svg>
      </div>
    </div>
  );
}
