"use client";

import Image from "next/image";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { photoReady } from "@/lib/photo-transition";
import type { ProductKind } from "@/server/db/enums";
import { ProductPlaceholder } from "../art";

export type GalleryImage = { path: string; alt: string; width: number; height: number };

/**
 * Galería de la ficha. En el celular las fotos se deslizan; en la compu, la principal
 * se agranda siguiendo el mouse. Tocar o hacer clic abre la foto a pantalla completa.
 */
export function Gallery({ images, name, kind, seed }: { images: GalleryImage[]; name: string; kind: ProductKind; seed: number }) {
  const [active, setActive] = useState(0);
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null);
  const [lightbox, setLightbox] = useState(false);
  const trackRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  // Avisa a la transición desde el catálogo que la foto principal ya está en pantalla.
  useLayoutEffect(() => photoReady(rootRef.current), [images]);

  // Si cambian las fotos (por ejemplo, al elegir otro color), volver a la primera.
  const [lastImages, setLastImages] = useState(images);
  if (lastImages !== images) {
    setLastImages(images);
    setActive(0);
  }

  useEffect(() => {
    trackRef.current?.scrollTo({ left: 0 });
  }, [images]);

  useEffect(() => {
    const d = dialogRef.current;
    if (!d) return;
    if (lightbox && !d.open) d.showModal();
    if (!lightbox && d.open) d.close();
  }, [lightbox]);

  if (!images.length) {
    return (
      <div ref={rootRef} data-vt-target className="relative aspect-[4/5] overflow-hidden rounded-[2px]">
        <ProductPlaceholder kind={kind} seed={seed} draw />
      </div>
    );
  }

  const current = images[Math.min(active, images.length - 1)]!;
  const go = (i: number) => {
    const n = (i + images.length) % images.length;
    setActive(n);
    const track = trackRef.current;
    if (track) track.scrollTo({ left: n * track.clientWidth, behavior: "smooth" });
  };

  return (
    <div ref={rootRef} className="flex flex-col gap-3 md:flex-row-reverse md:gap-4">
      {/* Celular: carrusel deslizable */}
      <div data-vt-target className="relative md:hidden">
        <div
          ref={trackRef}
          onScroll={(e) => {
            const el = e.currentTarget;
            const i = Math.round(el.scrollLeft / el.clientWidth);
            if (i !== active) setActive(i);
          }}
          className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          aria-roledescription="carrusel"
          aria-label={`Fotos de ${name}`}
        >
          {images.map((img, i) => (
            <button
              key={img.path}
              type="button"
              onClick={() => setLightbox(true)}
              className="relative aspect-[4/5] w-full shrink-0 snap-center bg-arena"
              aria-label={`Ampliar foto ${i + 1} de ${images.length}`}
            >
              <Image src={`/media/${img.path}`} alt={img.alt || name} fill priority={i === 0} sizes="100vw" className="object-cover" />
            </button>
          ))}
        </div>
        {images.length > 1 && (
          <div className="absolute inset-x-0 bottom-3 flex justify-center gap-1.5" aria-hidden="true">
            {images.map((img, i) => (
              <span key={img.path} className={`h-1.5 rounded-full bg-espuma transition-all ${i === active ? "w-5" : "w-1.5 opacity-60"}`} />
            ))}
          </div>
        )}
      </div>

      {/* Compu: foto grande con zoom */}
      <button
        type="button"
        onClick={() => setLightbox(true)}
        onMouseMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          setZoom({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 });
        }}
        onMouseLeave={() => setZoom(null)}
        data-vt-target
        className="relative hidden aspect-[4/5] flex-1 cursor-zoom-in overflow-hidden rounded-[2px] bg-arena md:block"
        aria-label="Ampliar foto"
      >
        <Image
          key={current.path}
          src={`/media/${current.path}`}
          alt={current.alt || name}
          fill
          priority
          sizes="(max-width: 1320px) 50vw, 640px"
          className="object-cover transition-transform duration-300 ease-out [animation:ib-fade_.5s_ease]"
          style={zoom ? { transform: "scale(1.9)", transformOrigin: `${zoom.x}% ${zoom.y}%` } : undefined}
        />
      </button>

      {images.length > 1 && (
        <div className="hidden w-20 shrink-0 flex-col gap-3 md:flex" role="list" aria-label="Miniaturas">
          {images.map((img, i) => (
            <button
              key={img.path}
              type="button"
              role="listitem"
              onClick={() => setActive(i)}
              aria-label={`Ver foto ${i + 1}`}
              aria-current={i === active ? "true" : undefined}
              className={`relative aspect-[4/5] overflow-hidden rounded-[2px] bg-arena transition ${i === active ? "ring-1 ring-marea ring-offset-2 ring-offset-espuma" : "opacity-70 hover:opacity-100"}`}
            >
              <Image src={`/media/${img.path}`} alt="" fill sizes="80px" className="object-cover" />
            </button>
          ))}
        </div>
      )}

      <dialog
        ref={dialogRef}
        onClose={() => setLightbox(false)}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") go(active + 1);
          if (e.key === "ArrowLeft") go(active - 1);
        }}
        className="m-0 h-dvh max-h-none w-screen max-w-none bg-espuma p-0 backdrop:bg-marea/40"
        aria-label={`Fotos de ${name}`}
      >
        <div className="relative flex h-full items-center justify-center">
          <Image src={`/media/${current.path}`} alt={current.alt || name} fill sizes="100vw" className="object-contain" />
          <button type="button" onClick={() => setLightbox(false)} aria-label="Cerrar" className="absolute top-3 right-3 grid size-12 place-items-center rounded-full bg-espuma/90 text-3xl">
            ×
          </button>
          {images.length > 1 && (
            <>
              <button type="button" onClick={() => go(active - 1)} aria-label="Foto anterior" className="absolute left-3 grid size-12 place-items-center rounded-full bg-espuma/90 text-xl">
                ←
              </button>
              <button type="button" onClick={() => go(active + 1)} aria-label="Foto siguiente" className="absolute right-3 grid size-12 place-items-center rounded-full bg-espuma/90 text-xl">
                →
              </button>
              <span className="absolute bottom-4 rounded-full bg-espuma/90 px-3 py-1 text-sm tabular-nums">
                {active + 1} / {images.length}
              </span>
            </>
          )}
        </div>
      </dialog>
    </div>
  );
}
