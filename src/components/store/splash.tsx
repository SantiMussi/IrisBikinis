/**
 * Pantalla de entrada: estrella que entra girando, IRIS letra por letra, una ola que
 * sube y se lleva todo. Solo CSS (no frena la hidratación) y una vez por sesión:
 * el script corre antes del primer pintado y la marca para saltear si ya se vio.
 * Para verlo de nuevo: agregar ?splash=1 a la dirección.
 */
const SKIP_SCRIPT = `try{var s=document.getElementById("ib-splash");var f=/[?&]splash=1/.test(location.search);if(!f&&sessionStorage.getItem("ib-splash")||matchMedia("(prefers-reduced-motion: reduce)").matches){s.setAttribute("data-skip","")}else{sessionStorage.setItem("ib-splash","1");document.documentElement.style.overflow="hidden";setTimeout(function(){document.documentElement.style.overflow=""},2600)}s.addEventListener("click",function(){s.setAttribute("data-skip","");document.documentElement.style.overflow=""})}catch(e){}`;

function wavePath(height: number) {
  const mid = height / 2;
  let d = `M0 ${height} L0 ${mid}`;
  for (let x = 0; x < 2880; x += 240) d += ` Q${x + 60} 0 ${x + 120} ${mid} T${x + 240} ${mid}`;
  return `${d} L2880 ${height} Z`;
}

const BUBBLES = [
  { left: "12%", size: 14, delay: 1.25 },
  { left: "27%", size: 8, delay: 1.45 },
  { left: "44%", size: 18, delay: 1.3 },
  { left: "61%", size: 10, delay: 1.55 },
  { left: "76%", size: 16, delay: 1.35 },
  { left: "89%", size: 7, delay: 1.5 },
];

export function Splash() {
  return (
    <>
      <div id="ib-splash" className="ib-splash" aria-hidden="true" suppressHydrationWarning>
        <div className="ib-splash-mark">
          <svg className="ib-splash-star" viewBox="0 0 100 100" fill="none" stroke="#1C3D63" strokeWidth="2" strokeLinejoin="round">
            <path d="M50 6 C54 30 58 36 94 38 C66 52 64 58 76 92 C56 70 46 70 24 92 C34 60 32 52 6 38 C40 36 46 30 50 6 Z" />
            <circle cx="50" cy="48" r="1.6" fill="#1C3D63" />
          </svg>
          <span className="ib-splash-word font-display">
            {"IRIS".split("").map((l, i) => (
              <span key={i} style={{ animationDelay: `${0.25 + i * 0.09}s` }}>
                {l}
              </span>
            ))}
          </span>
          <span className="ib-splash-sub">BIKINIS</span>
        </div>
        <div className="ib-splash-sea">
          <svg className="ib-splash-wave" width="2880" height="60" viewBox="0 0 2880 60" preserveAspectRatio="none">
            <path d={wavePath(60)} fill="#2B6F7E" />
          </svg>
          <div className="ib-splash-body">
            {BUBBLES.map((b) => (
              <span key={b.left} style={{ left: b.left, width: b.size, height: b.size, animationDelay: `${b.delay}s` }} />
            ))}
          </div>
        </div>
      </div>
      <script dangerouslySetInnerHTML={{ __html: SKIP_SCRIPT }} />
    </>
  );
}
