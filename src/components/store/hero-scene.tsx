/**
 * La portada es un afiche de atardecer: cielo espuma, un sol color concha a medio esconderse
 * con las franjas de los carteles de surf, y el mar en bandas planas que se pone hondo hasta
 * el turquesa de "Colecciones" (bajar es meterse al agua). Lo único que se mueve es el sol,
 * que sube al entrar, y su reflejo, que titila.
 */

/** Bandas de agua, del horizonte a lo hondo; la última es el color de "Colecciones". */
const BANDS = [
  { top: "0%", color: "#A9D0D6" },
  { top: "12%", color: "#6FAAB6" },
  { top: "34%", color: "#3F94A6" },
  { top: "62%", color: "#2B6F7E" },
];

/** Rayitas del reflejo: más anchas cerca del horizonte, más cortas a medida que bajan. */
const GLINTS = [
  { top: "5%", w: "78%", delay: "0s" },
  { top: "17%", w: "60%", delay: "0.6s" },
  { top: "29%", w: "66%", delay: "1.3s" },
  { top: "42%", w: "44%", delay: "0.3s" },
  { top: "55%", w: "50%", delay: "1.8s" },
  { top: "68%", w: "30%", delay: "0.9s" },
  { top: "81%", w: "18%", delay: "2.2s" },
];

export function HeroScene() {
  return (
    <div className="absolute inset-0 -z-10 overflow-hidden" aria-hidden="true">
      <div className="ib-sky absolute inset-0" />
      <div className="ib-sun-col">
        <div className="ib-sun" />
      </div>
      <div className="ib-sea">
        {BANDS.map((b) => (
          <i key={b.top} style={{ top: b.top, background: b.color }} />
        ))}
        <div className="ib-sun-col">
          {GLINTS.map((g) => (
            <span key={g.top} className="ib-glint" style={{ top: g.top, width: g.w, animationDelay: g.delay }} />
          ))}
        </div>
      </div>
      <div className="ib-grain absolute inset-0" />
    </div>
  );
}
