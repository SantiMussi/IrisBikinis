"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { waitForPhoto } from "@/lib/photo-transition";

type VTDocument = Document & { startViewTransition?: (cb: () => Promise<void>) => { finished: Promise<void> } };

/**
 * Al tocar una tarjeta de producto, su foto viaja y se acomoda en la galería de la ficha.
 * Si el navegador no sabe hacerlo, o la persona pidió menos movimiento, se navega normal.
 */
export function PhotoTransitions() {
  const router = useRouter();

  useEffect(() => {
    const doc = document as VTDocument;
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = (e.target as Element | null)?.closest?.<HTMLAnchorElement>("a[data-vt]");
      if (!link || link.target === "_blank") return;
      if (!doc.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const href = link.getAttribute("href");
      const photo = link.querySelector<HTMLElement>("[data-vt-photo]");
      if (!href || !photo) return;

      e.preventDefault();
      // La foto de la página actual (si es otra ficha) no participa: solo la tarjeta tocada.
      document.querySelectorAll("[data-vt-target]").forEach((el) => el.setAttribute("data-vt-old", ""));
      photo.style.viewTransitionName = "ib-photo";
      document.documentElement.classList.add("ib-vt");

      const t = doc.startViewTransition(async () => {
        router.push(href);
        await waitForPhoto();
        photo.style.viewTransitionName = "";
      });
      t.finished.finally(() => document.documentElement.classList.remove("ib-vt"));
    };
    // En captura, para adelantarse al Link (que respeta el preventDefault).
    window.addEventListener("click", onClick, true);
    return () => window.removeEventListener("click", onClick, true);
  }, [router]);

  return null;
}
