"use client";

import { useEffect } from "react";

/**
 * Interacción del hero playero:
 * - En la compu, las capas se mueven apenas siguiendo el mouse (profundidad): solo actualiza
 *   dos variables CSS; cada capa decide cuánto se mueve con --d.
 * - Tocar la escena deja una pisada en la arena o una onda en el agua.
 */
export function HeroPointer({ target }: { target: string }) {
  useEffect(() => {
    const el = document.getElementById(target);
    if (!el) return;
    const layer = el.querySelector<HTMLElement>("[data-fx-layer]");
    const sea = el.querySelector<HTMLElement>('[data-zone="sea"]');
    const ac = new AbortController();
    const { signal } = ac;

    let raf = 0;
    if (matchMedia("(pointer: fine)").matches) {
      const set = (x: number, y: number) => {
        el.style.setProperty("--mx", x.toFixed(3));
        el.style.setProperty("--my", y.toFixed(3));
      };
      el.addEventListener(
        "pointermove",
        (e) => {
          cancelAnimationFrame(raf);
          raf = requestAnimationFrame(() => {
            const r = el.getBoundingClientRect();
            set((e.clientX - r.left) / r.width - 0.5, (e.clientY - r.top) / r.height - 0.5);
          });
        },
        { signal },
      );
      el.addEventListener("pointerleave", () => (cancelAnimationFrame(raf), set(0, 0)), { signal });
    }

    let step = 0;
    el.addEventListener(
      "pointerdown",
      (e) => {
        if (!layer || !sea) return;
        if ((e.target as Element).closest("a, button, input, h1, p")) return;
        if (layer.childElementCount > 14) layer.firstElementChild?.remove();
        const box = layer.getBoundingClientRect();
        const fx = document.createElement("span");
        const zone = e.clientY >= sea.getBoundingClientRect().top ? "ripple" : "step";
        fx.className = `ib-fx ib-fx-${zone}`;
        if (zone === "step") fx.dataset.side = String(step++ % 2);
        fx.style.left = `${e.clientX - box.left}px`;
        fx.style.top = `${e.clientY - box.top}px`;
        fx.innerHTML = "<i></i><i></i><i></i>";
        fx.addEventListener("animationend", (ev) => ev.target === fx && fx.remove());
        layer.appendChild(fx);
      },
      { signal },
    );

    return () => {
      cancelAnimationFrame(raf);
      ac.abort();
    };
  }, [target]);
  return null;
}
