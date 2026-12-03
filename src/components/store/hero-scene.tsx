/**
 * La portada es el nombre, "Iris", enorme y con la mitad bajo el agua. Lo de arriba se lee
 * normal; lo de abajo se ve claro y ondulado, como a través del mar. Ese mar es el mismo
 * turquesa de "Colecciones": bajar es meterse al agua.
 * El ondulado arranca quieto y se empieza a mover cuando termina la splash (que lo usa quieto),
 * así el cambio no se nota y el celular no lo dibuja dos veces mientras baja el agua.
 *
 * Cuando termina la splash entra una pelota de playa por la derecha, cruza el agua y choca
 * suave contra la "s"; después se queda flotando ahí. Va adentro de la palabra (en las dos
 * capas, así también se hunde a medias) y se mide en em: siempre llega justo a la "s".
 * Encima, reflejos que titilan en el agua y una textura de papel impreso.
 * Easter egg: la pelota se puede agarrar, tirar o tocar para que salte (ver BallToy).
 */

import { BallToy } from "./ball-toy";

/** Rayitas de luz en el agua: [izquierda %, arriba %, ancho, demora]. */
const GLINTS: [number, number, string, string][] = [
  [6, 24, "clamp(14px,2.6vw,38px)", "0s"],
  [17, 60, "clamp(8px,1.4vw,20px)", "1.1s"],
  [27, 36, "clamp(16px,3vw,44px)", "0.5s"],
  [38, 72, "clamp(10px,1.8vw,26px)", "2s"],
  [49, 30, "clamp(12px,2.2vw,32px)", "1.6s"],
  [58, 64, "clamp(18px,3.4vw,50px)", "0.2s"],
  [67, 42, "clamp(8px,1.6vw,24px)", "2.6s"],
  [76, 76, "clamp(14px,2.8vw,40px)", "1.3s"],
  [85, 32, "clamp(10px,2vw,30px)", "0.8s"],
  [93, 58, "clamp(14px,3vw,44px)", "2.2s"],
];

function Ball() {
  return (
    <span className="ib-ball-path">
      <span className="ib-ball-play">
        <span className="ib-ball-bob">
          <span className="ib-ball" />
        </span>
      </span>
    </span>
  );
}

export function HeroScene() {
  return (
    <div className="absolute inset-0 -z-10 overflow-hidden" aria-hidden="true">
      <svg width="0" height="0" className="absolute">
        <filter id="ib-wobble" x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.01 0.07" numOctaves="2" seed="4">
            <animate attributeName="baseFrequency" begin="2.3s" dur="9s" values="0.01 0.07;0.014 0.09;0.01 0.07" repeatCount="indefinite" />
          </feTurbulence>
          <feDisplacementMap in="SourceGraphic" scale="12" />
        </filter>
      </svg>
      <div className="ib-water">
        {GLINTS.map(([left, top, width, delay]) => (
          <span key={left} className="ib-glint" style={{ left: `${left}%`, top: `${top}%`, width, animationDelay: delay }} />
        ))}
      </div>
      <div className="ib-above">
        <span className="ib-word font-display text-marea">
          Iris
          <Ball />
        </span>
      </div>
      <div className="ib-below">
        <span className="ib-word font-display">
          Iris
          <Ball />
        </span>
      </div>
      <div className="ib-grain" />
      <BallToy />
    </div>
  );
}
