/**
 * La portada es el nombre, "Iris", enorme y con la mitad bajo el agua. Lo de arriba se lee
 * normal; lo de abajo se ve claro y ondulado, como a través del mar. Ese mar es el mismo
 * turquesa de "Colecciones": bajar es meterse al agua.
 * El ondulado arranca quieto y se empieza a mover cuando termina la splash (que lo usa quieto),
 * así el cambio no se nota y el celular no lo dibuja dos veces mientras baja el agua.
 */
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
      <div className="ib-water" />
      <div className="ib-above">
        <span className="ib-word font-display text-marea">Iris</span>
      </div>
      <div className="ib-below">
        <span className="ib-word font-display">Iris</span>
      </div>
    </div>
  );
}
