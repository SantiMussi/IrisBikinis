"use client";

import Image from "next/image";
import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import type { ActionResult } from "@/lib/action-result";
import { useConfirm } from "./confirm-dialog";
import { Badge, Button, Card, Checkbox, Field, FormMessage, SubmitButton, inputClass, textareaClass } from "./ui";

export type TaxonomyItem = {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  position: number;
  isActive: boolean;
  isFeatured?: boolean;
  imagePath?: string | null;
  productCount: number;
};

type SaveAction = (id: number | null, prev: ActionResult, formData: FormData) => Promise<ActionResult>;

function TaxonomyForm({
  item,
  save,
  withCollectionFields,
  onDone,
}: {
  item: TaxonomyItem | null;
  save: SaveAction;
  withCollectionFields: boolean;
  onDone?: () => void;
}) {
  const [state, formAction] = useActionState(save.bind(null, item?.id ?? null), {});
  const formRef = useRef<HTMLFormElement>(null);
  const fe = state.fieldErrors ?? {};
  const prefix = item ? `t${item.id}` : "new";

  useEffect(() => {
    if (state.ok) {
      if (!item) formRef.current?.reset();
      onDone?.();
    }
  }, [state, item, onDone]);

  return (
    <form ref={formRef} action={formAction} className="grid gap-4 md:grid-cols-2">
      <Field label="Nombre" htmlFor={`${prefix}-name`} error={fe.name}>
        <input id={`${prefix}-name`} name="name" required defaultValue={item?.name} className={inputClass} />
      </Field>
      <Field label="URL" htmlFor={`${prefix}-slug`} error={fe.slug} hint="Se genera sola si la dejás vacía.">
        <input id={`${prefix}-slug`} name="slug" defaultValue={item?.slug} className={inputClass} />
      </Field>
      <Field label="Descripción" htmlFor={`${prefix}-description`} error={fe.description} className="md:col-span-2">
        <textarea id={`${prefix}-description`} name="description" defaultValue={item?.description ?? ""} className={`${textareaClass} min-h-20`} />
      </Field>
      <Field label="Orden" htmlFor={`${prefix}-position`} hint="Los números más bajos aparecen primero.">
        <input id={`${prefix}-position`} name="position" inputMode="numeric" defaultValue={item?.position ?? 0} className={inputClass} />
      </Field>
      <div className="flex flex-col justify-end gap-3 pb-1">
        <Checkbox name="isActive" label="Visible en la tienda" defaultChecked={item?.isActive ?? true} />
        {withCollectionFields && <Checkbox name="isFeatured" label="Destacar en la home" defaultChecked={item?.isFeatured ?? false} />}
      </div>
      {withCollectionFields && (
        <Field label="Imagen de portada" htmlFor={`${prefix}-image`} hint="Vertical 3:4. JPG, PNG o WebP, hasta 10 MB." className="md:col-span-2">
          <input
            id={`${prefix}-image`}
            name="image"
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif"
            className="text-sm file:mr-3 file:rounded-full file:border-0 file:bg-marea file:px-4 file:py-2 file:text-espuma"
          />
        </Field>
      )}
      <div className="flex flex-wrap items-center gap-3 md:col-span-2">
        <SubmitButton>{item ? "Guardar" : "Crear"}</SubmitButton>
        {item && onDone && (
          <Button type="button" variant="ghost" onClick={onDone}>
            Cancelar
          </Button>
        )}
      </div>
      <div className="md:col-span-2">
        <FormMessage state={state} />
      </div>
    </form>
  );
}

export function TaxonomyManager({
  items,
  save,
  remove,
  noun,
  withCollectionFields = false,
}: {
  items: TaxonomyItem[];
  save: SaveAction;
  remove: (id: number) => Promise<void>;
  noun: { singular: string; plural: string };
  withCollectionFields?: boolean;
}) {
  const [editing, setEditing] = useState<number | null>(null);
  const [pending, start] = useTransition();
  const [confirm, dialog] = useConfirm();

  return (
    <div className="flex flex-col gap-6">
      <Card title={`Nueva ${noun.singular}`}>
        <TaxonomyForm item={null} save={save} withCollectionFields={withCollectionFields} />
      </Card>

      <Card title={noun.plural[0]!.toUpperCase() + noun.plural.slice(1)}>
        {items.length === 0 ? (
          <p className="text-sm text-marea-suave">Todavía no hay {noun.plural}.</p>
        ) : (
          <ul className={`flex flex-col divide-y divide-linea ${pending ? "opacity-60" : ""}`}>
            {items.map((item) => (
              <li key={item.id} className="py-4">
                {editing === item.id ? (
                  <TaxonomyForm item={item} save={save} withCollectionFields={withCollectionFields} onDone={() => setEditing(null)} />
                ) : (
                  <div className="flex flex-wrap items-center gap-4">
                    {withCollectionFields && (
                      <div className="relative h-16 w-12 shrink-0 overflow-hidden rounded-md bg-arena">
                        {item.imagePath && <Image src={`/media/${item.imagePath}`} alt="" fill sizes="48px" className="object-cover" />}
                      </div>
                    )}
                    <div className="flex min-w-0 flex-1 flex-col gap-1">
                      <span className="font-medium">{item.name}</span>
                      <span className="text-xs text-marea-suave">
                        /{item.slug} · {Number(item.productCount)} productos
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      {!item.isActive && <Badge>Oculta</Badge>}
                      {item.isFeatured && <Badge tone="green">En la home</Badge>}
                      <Button size="sm" variant="secondary" onClick={() => setEditing(item.id)}>
                        Editar
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={async () => {
                          if (await confirm({ title: `¿Borrar “${item.name}”?`, message: "Los productos no se borran: solo dejan de estar agrupados acá.", confirmLabel: "Borrar" }))
                            start(() => remove(item.id));
                        }}
                      >
                        Borrar
                      </Button>
                    </div>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>
      {dialog}
    </div>
  );
}
