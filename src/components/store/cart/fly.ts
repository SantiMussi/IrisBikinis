/**
 * Animación de "agregar al carrito": la foto vuela en curva hasta la bolsita del header,
 * la bolsita rebota y salpica unas gotitas. Devuelve una promesa que termina al aterrizar.
 * Con movimiento reducido (o sin bolsita a la vista) termina enseguida.
 */
export function flyToCart(from: Element | null): Promise<void> {
  const target = document.querySelector<HTMLElement>("[data-cart-button]");
  if (!target || !from || matchMedia("(prefers-reduced-motion: reduce)").matches) return Promise.resolve();
  const t = target.getBoundingClientRect();
  if (t.bottom < 0 || t.top > innerHeight) return Promise.resolve();

  const f = from.getBoundingClientRect();
  const size = Math.min(f.width, f.height, 180);
  const sx = f.left + f.width / 2 - size / 2;
  const sy = f.top + f.height / 2 - size / 2;
  const dx = t.left + t.width / 2 - (sx + size / 2);
  const dy = t.top + t.height / 2 - (sy + size / 2);

  // Afuera mueve en X (parejo) y adentro en Y (acelerando): juntos dibujan una curva.
  const outer = document.createElement("div");
  outer.setAttribute("aria-hidden", "true");
  Object.assign(outer.style, { position: "fixed", left: `${sx}px`, top: `${sy}px`, width: `${size}px`, height: `${size}px`, zIndex: "90", pointerEvents: "none" });
  const inner = document.createElement("div");
  Object.assign(inner.style, {
    width: "100%",
    height: "100%",
    borderRadius: "999px",
    overflow: "hidden",
    background: "var(--color-laguna-clara)",
    boxShadow: "0 12px 30px -8px rgb(28 61 99 / 0.45)",
    border: "3px solid var(--color-espuma)",
  });
  // En el carrusel del celular hay varias fotos: la que se ve es la alineada con el marco.
  const imgs = Array.from(from.querySelectorAll("img"));
  const img = imgs.find((i) => Math.abs(i.getBoundingClientRect().left - f.left) < 4) ?? imgs[0];
  if (img?.currentSrc) {
    const clone = document.createElement("img");
    clone.src = img.currentSrc;
    clone.alt = "";
    Object.assign(clone.style, { width: "100%", height: "100%", objectFit: "cover" });
    inner.appendChild(clone);
  }
  outer.appendChild(inner);
  document.body.appendChild(outer);

  const duration = 750;
  const end = 22 / size;
  outer.animate([{ transform: "translateX(0)" }, { transform: `translateX(${dx}px)` }], { duration, easing: "cubic-bezier(.45,0,.55,1)", fill: "forwards" });
  const flight = inner.animate(
    [
      { transform: "translateY(0) scale(.55)", opacity: 0.2 },
      { transform: `translateY(${Math.min(-60, dy * 0.15 - 80)}px) scale(.5)`, opacity: 1, offset: 0.3 },
      { transform: `translateY(${dy}px) scale(${end})`, opacity: 0.9 },
    ],
    { duration, easing: "cubic-bezier(.5,0,.75,.4)", fill: "forwards" },
  );

  return flight.finished
    .catch(() => undefined)
    .then(() => {
      outer.remove();
      splash(target);
    });
}

function splash(target: HTMLElement) {
  target.animate(
    [{ transform: "scale(1)" }, { transform: "scale(1.28) rotate(-8deg)" }, { transform: "scale(.92) rotate(4deg)" }, { transform: "scale(1)" }],
    { duration: 520, easing: "cubic-bezier(.3,1.5,.5,1)" },
  );
  const r = target.getBoundingClientRect();
  const cx = r.left + r.width / 2;
  const cy = r.top + r.height / 2;

  const ring = document.createElement("span");
  Object.assign(ring.style, {
    position: "fixed",
    left: `${cx - 22}px`,
    top: `${cy - 22}px`,
    width: "44px",
    height: "44px",
    borderRadius: "999px",
    border: "2px solid var(--color-laguna)",
    zIndex: "90",
    pointerEvents: "none",
  });
  document.body.appendChild(ring);
  ring.animate([{ transform: "scale(.4)", opacity: 0.9 }, { transform: "scale(1.6)", opacity: 0 }], { duration: 600, easing: "ease-out" }).finished.then(
    () => ring.remove(),
    () => ring.remove(),
  );

  const drops = 7;
  for (let i = 0; i < drops; i++) {
    const a = -Math.PI / 2 + (i - (drops - 1) / 2) * 0.42;
    const dist = 26 + (i % 3) * 8;
    const s = 5 + (i % 2) * 2;
    const d = document.createElement("span");
    Object.assign(d.style, {
      position: "fixed",
      left: `${cx - s / 2}px`,
      top: `${cy - s / 2}px`,
      width: `${s}px`,
      height: `${s * 1.3}px`,
      borderRadius: "50% 50% 50% 50% / 60% 60% 40% 40%",
      background: i % 2 ? "var(--color-laguna)" : "var(--color-bruma)",
      zIndex: "90",
      pointerEvents: "none",
    });
    document.body.appendChild(d);
    const x = Math.cos(a) * dist;
    const y = Math.sin(a) * dist;
    d.animate(
      [
        { transform: "translate(0,0) scale(.6)", opacity: 1 },
        { transform: `translate(${x}px, ${y}px) scale(1)`, opacity: 1, offset: 0.55 },
        { transform: `translate(${x * 1.2}px, ${y + 22}px) scale(.5)`, opacity: 0 },
      ],
      { duration: 700, easing: "cubic-bezier(.2,.7,.4,1)" },
    ).finished.then(
      () => d.remove(),
      () => d.remove(),
    );
  }
}
