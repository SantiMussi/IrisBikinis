"use client";

import { useActionState, useState } from "react";
import { ImagePrepError, prepareImage } from "@/lib/client-image";
import { keepValues } from "@/lib/keep-values";
import type { ActionResult } from "@/lib/action-result";
import { KIND_LABELS, PRODUCT_KINDS, PRODUCT_STATUSES, STATUS_LABELS } from "@/server/db/enums";
import { Card, Checkbox, Field, FormMessage, SubmitButton, inputClass, textareaClass } from "../ui";

type Option = { id: number; name: string };

export type ProductFormValues = {
  name: string;
  slug: string;
  kind: (typeof PRODUCT_KINDS)[number];
  status: (typeof PRODUCT_STATUSES)[number];
  setMode: "OWN_STOCK" | "COMPOSED" | null;
  price: number | "";
  compareAtPrice: number | null;
  categoryId: number | null;
  collectionIds: number[];
  description: string;
  details: string;
  isFeatured: boolean;
  isNew: boolean;
  seoTitle: string;
  seoDescription: string;
};

export const emptyProduct: ProductFormValues = {
  name: "",
  slug: "",
  kind: "TOP",
  status: "DRAFT",
  setMode: null,
  price: "",
  compareAtPrice: null,
  categoryId: null,
  collectionIds: [],
  description: "",
  details: "",
  isFeatured: false,
  isNew: true,
  seoTitle: "",
  seoDescription: "",
};

export function ProductForm({
  action,
  initial,
  categories,
  collections,
  submitLabel,
  withPhotos = false,
}: {
  action: (prev: ActionResult, formData: FormData) => Promise<ActionResult>;
  initial: ProductFormValues;
  categories: Option[];
  collections: Option[];
  submitLabel: string;
  /** Al crear: permite elegir fotos que se suben junto con el producto. */
  withPhotos?: boolean;
}) {
  const [photos, setPhotos] = useState<{ file: File; preview: string }[]>([]);
  const [state, formAction, pending] = useActionState(async (prev: ActionResult, fd: FormData): Promise<ActionResult> => {
    fd.delete("images");
    if (withPhotos) {
      try {
        // Achicadas en el navegador para no pasar el límite del servidor.
        for (const { file } of photos) fd.append("images", await prepareImage(file));
      } catch (err) {
        return { error: err instanceof ImagePrepError ? err.message : "No se pudieron preparar las fotos." };
      }
    }
    return action(prev, fd);
  }, {});
  const [kind, setKind] = useState(initial.kind);
  const fe = state.fieldErrors ?? {};

  return (
    <form onSubmit={keepValues(formAction)} className="flex flex-col gap-6">
      <Card title="Datos" description="Lo que ve la clienta en la tienda.">
        <div className="grid gap-5 md:grid-cols-2">
          <Field label="Nombre" htmlFor="name" error={fe.name} className="md:col-span-2">
            <input id="name" name="name" required defaultValue={initial.name} className={inputClass} placeholder="Top Caracola" />
          </Field>
          <Field label="Tipo" htmlFor="kind" error={fe.kind}>
            <select id="kind" name="kind" value={kind} onChange={(e) => setKind(e.target.value as typeof kind)} className={inputClass}>
              {PRODUCT_KINDS.map((k) => (
                <option key={k} value={k}>
                  {KIND_LABELS[k]}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Estado" htmlFor="status" error={fe.status} hint="Solo los publicados se ven en la tienda.">
            <select id="status" name="status" defaultValue={initial.status} className={inputClass}>
              {PRODUCT_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABELS[s]}
                </option>
              ))}
            </select>
          </Field>

          {kind === "SET" && (
            <fieldset className="flex flex-col gap-3 rounded-xl bg-arena/60 p-4 md:col-span-2">
              <legend className="sr-only">Cómo se arma el conjunto</legend>
              <span className="text-sm font-medium">¿Cómo se arma el conjunto?</span>
              <label className="flex cursor-pointer gap-3 text-sm">
                <input type="radio" name="setMode" value="COMPOSED" defaultChecked={initial.setMode !== "OWN_STOCK"} className="mt-1 accent-laguna-honda" />
                <span>
                  <strong className="font-medium">Con partes que ya existen.</strong> La clienta elige talle y color del top y de la bombacha por separado, y el stock se descuenta de cada parte.
                </span>
              </label>
              <label className="flex cursor-pointer gap-3 text-sm">
                <input type="radio" name="setMode" value="OWN_STOCK" defaultChecked={initial.setMode === "OWN_STOCK"} className="mt-1 accent-laguna-honda" />
                <span>
                  <strong className="font-medium">Con stock propio.</strong> El conjunto se vende como una sola prenda, con sus propios talles y stock.
                </span>
              </label>
              {fe.setMode && <span className="text-sm text-alerta">{fe.setMode}</span>}
            </fieldset>
          )}

          <Field label="Precio (ARS)" htmlFor="price" error={fe.price} hint="Sin puntos ni centavos, por ejemplo 24900.">
            <input id="price" name="price" inputMode="numeric" required defaultValue={initial.price} className={inputClass} />
          </Field>
          <Field label="Precio anterior (opcional)" htmlFor="compareAtPrice" error={fe.compareAtPrice} hint="Se muestra tachado, para ofertas.">
            <input id="compareAtPrice" name="compareAtPrice" inputMode="numeric" defaultValue={initial.compareAtPrice ?? ""} className={inputClass} />
          </Field>
          <Field label="Categoría" htmlFor="categoryId" error={fe.categoryId}>
            <select id="categoryId" name="categoryId" defaultValue={initial.categoryId ?? ""} className={inputClass}>
              <option value="">Sin categoría</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </Field>
          <div className="flex flex-col gap-3">
            <span className="text-sm font-medium">Destacados</span>
            <Checkbox name="isNew" label="Mostrar como “Nuevo”" defaultChecked={initial.isNew} />
            <Checkbox name="isFeatured" label="Destacar en la home" defaultChecked={initial.isFeatured} />
          </div>
          {collections.length > 0 && (
            <fieldset className="flex flex-col gap-3 md:col-span-2">
              <legend className="mb-1 text-sm font-medium">Colecciones</legend>
              <div className="flex flex-wrap gap-x-6 gap-y-3">
                {collections.map((c) => (
                  <Checkbox key={c.id} name="collectionIds" value={c.id} label={c.name} defaultChecked={initial.collectionIds.includes(c.id)} />
                ))}
              </div>
            </fieldset>
          )}
          <Field label="Descripción" htmlFor="description" error={fe.description} className="md:col-span-2">
            <textarea id="description" name="description" defaultValue={initial.description} className={textareaClass} placeholder="Top triangular con lazo al cuello y a la espalda." />
          </Field>
          <Field label="Detalles (tela, forrería, cuidados)" htmlFor="details" error={fe.details} hint="Un detalle por línea." className="md:col-span-2">
            <textarea id="details" name="details" defaultValue={initial.details} className={textareaClass} />
          </Field>
        </div>
      </Card>

      <Card title="Buscadores y redes" description="Opcional. Si lo dejás vacío se usan el nombre y la descripción.">
        <div className="grid gap-5 md:grid-cols-2">
          <Field label="URL" htmlFor="slug" error={fe.slug} hint="Se genera sola a partir del nombre.">
            <input id="slug" name="slug" defaultValue={initial.slug} className={inputClass} placeholder="top-caracola" />
          </Field>
          <Field label="Título para Google" htmlFor="seoTitle" error={fe.seoTitle}>
            <input id="seoTitle" name="seoTitle" defaultValue={initial.seoTitle} maxLength={160} className={inputClass} />
          </Field>
          <Field label="Descripción para Google y WhatsApp" htmlFor="seoDescription" error={fe.seoDescription} className="md:col-span-2">
            <textarea id="seoDescription" name="seoDescription" defaultValue={initial.seoDescription} maxLength={300} className={`${textareaClass} min-h-20`} />
          </Field>
        </div>
      </Card>

      {withPhotos && (
        <Card title="Fotos" description="Opcional: también podés sumarlas después. La primera es la principal. Se achican solas antes de subir.">
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            Elegir fotos (hasta 8)
            <input
              type="file"
              multiple
              accept="image/*"
              onChange={(e) => {
                for (const p of photos) URL.revokeObjectURL(p.preview);
                setPhotos(Array.from(e.target.files ?? []).slice(0, 8).map((file) => ({ file, preview: URL.createObjectURL(file) })));
              }}
              className="text-sm file:mr-3 file:rounded-full file:border-0 file:bg-marea file:px-4 file:py-2 file:text-espuma"
            />
          </label>
          {photos.length > 0 && (
            <div className="mt-3 flex gap-2 overflow-x-auto">
              {photos.map(({ preview, file }) => (
                // eslint-disable-next-line @next/next/no-img-element -- vista previa local (blob:)
                <img key={preview} src={preview} alt={file.name} className="h-24 w-20 shrink-0 rounded-md bg-white object-cover" />
              ))}
            </div>
          )}
        </Card>
      )}

      <div className="sticky bottom-0 -mx-4 flex flex-wrap items-center gap-4 border-t border-linea bg-[#f6f4ec]/90 px-4 py-4 backdrop-blur sm:mx-0 sm:rounded-2xl sm:border">
        <SubmitButton pending={pending}>{submitLabel}</SubmitButton>
        <div className="min-w-0 flex-1">
          <FormMessage state={state} />
        </div>
      </div>
    </form>
  );
}
