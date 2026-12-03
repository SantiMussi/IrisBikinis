/**
 * Transición de la foto del catálogo a la ficha del producto (View Transitions del
 * navegador). La tarjeta marca su foto, se navega, y la galería avisa cuando ya está
 * en pantalla para que el navegador "mueva" una foto hasta la otra.
 */
let pending: (() => void) | null = null;

export const PHOTO_TRANSITION_TIMEOUT = 1500;

export function waitForPhoto() {
  return new Promise<void>((resolve) => {
    pending = resolve;
    setTimeout(resolve, PHOTO_TRANSITION_TIMEOUT);
  });
}

/** La galería la llama al montarse, después de dejar lista su foto principal. */
export function photoReady(root: HTMLElement | null) {
  root?.querySelectorAll("[data-vt-old]").forEach((el) => el.removeAttribute("data-vt-old"));
  if (root?.matches("[data-vt-old]")) root.removeAttribute("data-vt-old");
  pending?.();
  pending = null;
}
