"use client";

import Image from "next/image";
import { useActionState, useRef, useState, useTransition } from "react";
import type { ActionResult } from "@/lib/action-result";
import { Button, Card, FormMessage, SubmitButton, inputClass } from "../ui";

type Img = { id: number; path: string; alt: string; optionValueId: number | null; width: number; height: number };
type ColorValue = { id: number; label: string };

export function ImagesManager({
  images,
  colorValues,
  uploadAction,
  updateAction,
  deleteAction,
  moveAction,
}: {
  images: Img[];
  colorValues: ColorValue[];
  uploadAction: (prev: ActionResult, formData: FormData) => Promise<ActionResult>;
  updateAction: (imageId: number, formData: FormData) => Promise<void>;
  deleteAction: (imageId: number) => Promise<void>;
  moveAction: (imageId: number, direction: -1 | 1) => Promise<void>;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [previews, setPreviews] = useState<string[]>([]);
  const [pending, startTransition] = useTransition();
  const [state, formAction] = useActionState(async (prev: ActionResult, fd: FormData) => {
    const res = await uploadAction(prev, fd);
    if (res.ok) {
      formRef.current?.reset();
      setPreviews([]);
    }
    return res;
  }, {});

  return (
    <Card
      title="Fotos"
      description="La primera es la principal y la segunda aparece al pasar el mouse. Formato 4:5 vertical. Se optimizan solas."
    >
      <form ref={formRef} action={formAction} className="flex flex-col gap-4 rounded-xl border border-dashed border-laguna/50 bg-laguna-clara/20 p-4">
        <div className="flex flex-wrap items-end gap-4">
          <label className="flex min-w-60 flex-1 flex-col gap-1.5 text-sm font-medium">
            Elegir fotos (JPG, PNG, WebP; hasta 10 MB cada una)
            <input
              type="file"
              name="images"
              multiple
              accept="image/jpeg,image/png,image/webp,image/avif"
              onChange={(e) => setPreviews(Array.from(e.target.files ?? []).map((f) => URL.createObjectURL(f)))}
              className="text-sm file:mr-3 file:rounded-full file:border-0 file:bg-marea file:px-4 file:py-2 file:text-espuma"
            />
          </label>
          {colorValues.length > 0 && (
            <label className="flex flex-col gap-1.5 text-sm font-medium">
              ¿De qué color son?
              <select name="optionValueId" className={`${inputClass} w-48`} defaultValue="">
                <option value="">De todos los colores</option>
                {colorValues.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </label>
          )}
          <SubmitButton pendingText="Subiendo…">Subir</SubmitButton>
        </div>
        {previews.length > 0 && (
          <div className="flex gap-2 overflow-x-auto">
            {previews.map((src) => (
              // eslint-disable-next-line @next/next/no-img-element -- vista previa local (blob:)
              <img key={src} src={src} alt="" className="h-24 w-20 rounded-md object-cover" />
            ))}
          </div>
        )}
        <FormMessage state={state} />
      </form>

      {images.length === 0 ? (
        <p className="text-sm text-marea-suave">Todavía no hay fotos. Mientras tanto, la tienda muestra un dibujo de la prenda.</p>
      ) : (
        <ul className={`grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 ${pending ? "opacity-60" : ""}`}>
          {images.map((img, i) => (
            <li key={img.id} className="flex flex-col gap-2 rounded-xl border border-linea bg-white p-2">
              <div className="relative aspect-[4/5] overflow-hidden rounded-lg bg-arena">
                <Image src={`/media/${img.path}`} alt={img.alt} fill sizes="(max-width: 640px) 50vw, 240px" className="object-cover" />
                {i === 0 && <span className="absolute top-2 left-2 rounded-full bg-espuma px-2 py-0.5 text-[11px]">Principal</span>}
              </div>
              <form
                action={(fd) => startTransition(() => updateAction(img.id, fd))}
                className="flex flex-col gap-2"
              >
                <input name="alt" defaultValue={img.alt} aria-label="Descripción de la foto" placeholder="Descripción (para accesibilidad)" className="h-9 rounded-lg border border-linea px-2 text-xs" />
                {colorValues.length > 0 && (
                  <select name="optionValueId" defaultValue={img.optionValueId ?? ""} aria-label="Color de la foto" className="h-9 rounded-lg border border-linea px-2 text-xs">
                    <option value="">Todos los colores</option>
                    {colorValues.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                )}
                <div className="flex items-center gap-1">
                  <Button type="submit" size="sm" variant="secondary" className="flex-1">
                    Guardar
                  </Button>
                  <Button type="button" size="sm" variant="ghost" aria-label="Mover antes" disabled={i === 0} onClick={() => startTransition(() => moveAction(img.id, -1))}>
                    ←
                  </Button>
                  <Button type="button" size="sm" variant="ghost" aria-label="Mover después" disabled={i === images.length - 1} onClick={() => startTransition(() => moveAction(img.id, 1))}>
                    →
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    aria-label="Borrar foto"
                    onClick={() => {
                      if (window.confirm("¿Borrar esta foto?")) startTransition(() => deleteAction(img.id));
                    }}
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
                      <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />
                    </svg>
                  </Button>
                </div>
              </form>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
