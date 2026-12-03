"use client";

import { useEffect } from "react";

/**
 * En la compu, las capas del hero se mueven apenas siguiendo el mouse (profundidad).
 * Solo actualiza dos variables CSS; cada capa decide cuánto se mueve con --d.
 */
export function HeroPointer({ target }: { target: string }) {
  useEffect(() => {
    const el = document.getElementById(target);
    if (!el || !matchMedia("(pointer: fine)").matches) return;
    let raf = 0;
    const set = (x: number, y: number) => {
      el.style.setProperty("--mx", x.toFixed(3));
      el.style.setProperty("--my", y.toFixed(3));
    };
    const onMove = (e: PointerEvent) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const r = el.getBoundingClientRect();
        set((e.clientX - r.left) / r.width - 0.5, (e.clientY - r.top) / r.height - 0.5);
      });
    };
    const onLeave = () => {
      cancelAnimationFrame(raf);
      set(0, 0);
    };
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
    };
  }, [target]);
  return null;
}
