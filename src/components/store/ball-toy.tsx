"use client";

import { useEffect, useRef } from "react";

/**
 * Easter egg: la pelota del hero se puede agarrar y tirar, o tocar para que salte.
 * Cae con gravedad, rebota en los bordes del hero, flota en el agua y, cuando se calma,
 * vuelve sola a apoyarse en la "s" (y ahí sigue la animación de siempre).
 *
 * La posición se escribe como variables en la escena (--bx, --by, --br) y la usan las dos
 * copias de la pelota (arriba y abajo del agua), así se ve hundida a medias igual que siempre.
 */
export function BallToy() {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const scene = ref.current?.parentElement;
    if (!scene) return;
    const home = scene.querySelector<HTMLElement>(".ib-above .ib-ball-path");
    const waterEl = scene.querySelector<HTMLElement>(".ib-water");
    if (!home || !waterEl) return;

    // Desplazamiento respecto del lugar de reposo, en px; velocidad en px/s; giro en grados
    let x = 0, y = 0, vx = 0, vy = 0, rot = 0;
    let raf = 0, last = 0;
    let drag: { id: number; dx: number; dy: number; t0: number; sx: number; sy: number; moved: boolean; hist: { t: number; x: number; y: number }[] } | null = null;
    let wasInWater = true;

    const write = () => {
      scene.style.setProperty("--bx", `${x}px`);
      scene.style.setProperty("--by", `${y}px`);
      scene.style.setProperty("--br", `${rot}deg`);
    };

    /** Centro y radio de la pelota en reposo, y los límites del hero, en coordenadas de pantalla. */
    const measure = () => {
      const h = home.getBoundingClientRect();
      const s = scene.getBoundingClientRect();
      const w = waterEl.getBoundingClientRect();
      return { cx: h.left + h.width / 2, cy: h.top + h.width / 2, r: h.width / 2, box: s, surface: w.top };
    };

    const splash = (px: number, py: number, strength: number) => {
      const n = 6;
      for (let i = 0; i < n; i++) {
        const d = document.createElement("span");
        d.className = "ib-drop";
        d.style.left = `${px - scene.getBoundingClientRect().left}px`;
        d.style.top = `${py - scene.getBoundingClientRect().top}px`;
        scene.appendChild(d);
        const ang = Math.PI * (0.15 + (0.7 * i) / (n - 1)) + (Math.random() - 0.5) * 0.3;
        const dist = (18 + Math.random() * 22) * strength;
        d.animate(
          [
            { transform: "translate(-50%, -50%) scale(1)", opacity: 0.9 },
            { transform: `translate(calc(-50% + ${-Math.cos(ang) * dist}px), calc(-50% + ${-Math.sin(ang) * dist}px)) scale(0.8)`, opacity: 0.9, offset: 0.5 },
            { transform: `translate(calc(-50% + ${-Math.cos(ang) * dist * 1.5}px), calc(-50% + ${-Math.sin(ang) * dist * 0.2}px)) scale(0.4)`, opacity: 0 },
          ],
          { duration: 550 + Math.random() * 200, easing: "cubic-bezier(.2,.7,.4,1)" },
        ).onfinish = () => d.remove();
      }
    };

    const step = (t: number) => {
      // Pasos chicos y fijos: la física se comporta igual aunque el navegador dé pocos cuadros
      let rest = Math.min((t - last) / 1000, 0.1);
      last = t;
      const m = measure();
      while (rest > 0 && raf) {
        const dt = Math.min(rest, 1 / 120);
        rest -= dt;
        integrate(m, dt);
      }
      if (!raf) return;
      write();
      raf = requestAnimationFrame(step);
    };

    const integrate = (m: ReturnType<typeof measure>, dt: number) => {
      const r = m.r;
      const g = r * 70; // la gravedad escala con la pelota: se siente igual en celu y compu

      if (!drag) {
        const cy = m.cy + y;
        // Qué parte de la pelota está bajo el agua (0 a 1)
        const sub = Math.min(1, Math.max(0, (cy - m.surface + r) / (2 * r)));
        // Flota hundida un 45%, como en reposo
        vy += (g - g * 2.2 * sub) * dt;
        const damp = Math.exp(-(0.15 + 3.2 * sub) * dt);
        vx *= damp;
        vy *= damp;
        // Flotando, la corriente la lleva de vuelta a la "s"
        if (sub > 0.2) vx += -x * 3 * sub * dt;

        const inWater = sub > 0.5;
        if (inWater && !wasInWater && vy > r * 10) splash(m.cx + x, m.surface, Math.min(2, vy / (r * 25)));
        wasInWater = inWater;

        x += vx * dt;
        y += vy * dt;

        // Bordes del hero: rebota
        const b = m.box, bounce = 0.72;
        const left = b.left + r - m.cx, right = b.right - r - m.cx, top = b.top + r - m.cy, bottom = b.bottom - r - m.cy;
        if (x < left) { x = left; vx = Math.abs(vx) * bounce; }
        if (x > right) { x = right; vx = -Math.abs(vx) * bounce; }
        if (y < top) { y = top; vy = Math.abs(vy) * bounce; }
        if (y > bottom) { y = bottom; vy = -Math.abs(vy) * bounce; }

        rot += ((vx * dt) / r) * (180 / Math.PI);

        // Ya está quieta en su lugar: se apaga el loop y sigue la animación de CSS
        if (Math.abs(x) < 0.5 && Math.abs(y) < r * 0.15 && Math.hypot(vx, vy) < r * 0.4) {
          x = 0; y = 0; vx = 0; vy = 0;
          write();
          scene.removeAttribute("data-ball-play");
          raf = 0;
        }
      }
    };

    const run = () => {
      scene.setAttribute("data-ball-play", "");
      if (!raf) {
        last = performance.now();
        raf = requestAnimationFrame(step);
      }
    };

    const onDown = (e: PointerEvent) => {
      const ball = (e.target as Element).closest(".ib-ball");
      if (!ball || drag) return;
      e.preventDefault();
      scene.setPointerCapture(e.pointerId);
      const m = measure();
      drag = { id: e.pointerId, dx: e.clientX - (m.cx + x), dy: e.clientY - (m.cy + y), t0: performance.now(), sx: e.clientX, sy: e.clientY, moved: false, hist: [] };
      vx = 0; vy = 0;
      scene.setAttribute("data-ball-grab", "");
      run();
    };

    const onMove = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.id) return;
      const m = measure();
      x = e.clientX - drag.dx - m.cx;
      y = e.clientY - drag.dy - m.cy;
      if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 6) drag.moved = true;
      const now = performance.now();
      drag.hist.push({ t: now, x: e.clientX, y: e.clientY });
      while (drag.hist.length > 2 && now - drag.hist[0]!.t > 90) drag.hist.shift();
    };

    const onUp = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.id) return;
      const r = measure().r;
      if (!drag.moved && performance.now() - drag.t0 < 350) {
        // Un toque: patadita para arriba
        vy = -r * 38;
        vx = (Math.random() - 0.5) * r * 16;
      } else {
        const h = drag.hist, a = h[0], z = h[h.length - 1];
        if (a && z && z.t > a.t) {
          const max = r * 90;
          vx = Math.max(-max, Math.min(max, ((z.x - a.x) / (z.t - a.t)) * 1000));
          vy = Math.max(-max, Math.min(max, ((z.y - a.y) / (z.t - a.t)) * 1000));
        }
      }
      drag = null;
      scene.removeAttribute("data-ball-grab");
    };

    scene.addEventListener("pointerdown", onDown);
    scene.addEventListener("pointermove", onMove);
    scene.addEventListener("pointerup", onUp);
    scene.addEventListener("pointercancel", onUp);
    return () => {
      cancelAnimationFrame(raf);
      scene.removeEventListener("pointerdown", onDown);
      scene.removeEventListener("pointermove", onMove);
      scene.removeEventListener("pointerup", onUp);
      scene.removeEventListener("pointercancel", onUp);
    };
  }, []);

  return <span ref={ref} hidden />;
}
