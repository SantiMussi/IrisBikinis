"use client";

import { useActionState, useState } from "react";
import type { ActionResult } from "@/lib/action-result";
import { Button, Card, Checkbox, FormMessage, SubmitButton, inputClass } from "../ui";

type Value = { id?: number; label: string; swatchHex: string | null; key: string };
type Option = { id?: number; name: string; isColor: boolean; values: Value[]; key: string };

let seq = 0;
const k = () => `n${++seq}`;

const PRESETS: { label: string; option: () => Option }[] = [
  {
    label: "Talle XS–XL",
    option: () => ({ name: "Talle", isColor: false, key: k(), values: ["XS", "S", "M", "L", "XL"].map((l) => ({ label: l, swatchHex: null, key: k() })) }),
  },
  {
    label: "Talle numérico",
    option: () => ({ name: "Talle", isColor: false, key: k(), values: ["1", "2", "3", "4"].map((l) => ({ label: l, swatchHex: null, key: k() })) }),
  },
  { label: "Talle único", option: () => ({ name: "Talle", isColor: false, key: k(), values: [{ label: "Único", swatchHex: null, key: k() }] }) },
  { label: "Color", option: () => ({ name: "Color", isColor: true, key: k(), values: [{ label: "", swatchHex: "#3f94a6", key: k() }] }) },
  { label: "Otra opción", option: () => ({ name: "", isColor: false, key: k(), values: [{ label: "", swatchHex: null, key: k() }] }) },
];

export function OptionsEditor({
  action,
  initial,
}: {
  action: (prev: ActionResult, formData: FormData) => Promise<ActionResult>;
  initial: { id: number; name: string; isColor: boolean; values: { id: number; label: string; swatchHex: string | null }[] }[];
}) {
  const [state, formAction] = useActionState(action, {});
  const [options, setOptions] = useState<Option[]>(() =>
    initial.map((o) => ({ ...o, key: `o${o.id}`, values: o.values.map((v) => ({ ...v, key: `v${v.id}` })) })),
  );

  const update = (i: number, fn: (o: Option) => Option) => setOptions((all) => all.map((o, j) => (j === i ? fn(o) : o)));
  const payload = JSON.stringify(
    options.map((o) => ({ id: o.id, name: o.name, isColor: o.isColor, values: o.values.map((v) => ({ id: v.id, label: v.label, swatchHex: v.swatchHex })) })),
  );
  const combos = options.reduce((acc, o) => acc * Math.max(o.values.length, 0), 1);

  return (
    <Card
      title="Opciones"
      description="Talles, colores o lo que quieras. Cada combinación es una variante con su propio stock."
    >
      <form action={formAction} className="flex flex-col gap-5">
        <input type="hidden" name="options" value={payload} />

        {options.length === 0 && (
          <p className="rounded-xl bg-arena/60 px-4 py-3 text-sm text-marea-suave">
            Sin opciones: el producto tiene una sola variante. Sumá un talle o un color si los necesitás.
          </p>
        )}

        {options.map((opt, i) => (
          <div key={opt.key} className="flex flex-col gap-4 rounded-xl border border-linea bg-white/60 p-4">
            <div className="flex flex-wrap items-end gap-3">
              <label className="flex min-w-48 flex-1 flex-col gap-1.5 text-sm font-medium">
                Nombre de la opción
                <input
                  value={opt.name}
                  onChange={(e) => update(i, (o) => ({ ...o, name: e.target.value }))}
                  className={inputClass}
                  placeholder="Talle, Color, Copa…"
                  required
                />
              </label>
              <Checkbox
                label="Es un color"
                checked={opt.isColor}
                onChange={(e) => update(i, (o) => ({ ...o, isColor: e.target.checked }))}
              />
              <Button type="button" variant="ghost" size="sm" onClick={() => setOptions((all) => all.filter((_, j) => j !== i))}>
                Quitar opción
              </Button>
            </div>

            <div className="flex flex-wrap gap-2">
              {opt.values.map((val, j) => (
                <div key={val.key} className="flex items-center gap-1 rounded-full border border-linea bg-white py-1 pr-1 pl-3">
                  {opt.isColor && (
                    <input
                      type="color"
                      aria-label={`Color de ${val.label || "este valor"}`}
                      value={val.swatchHex ?? "#3f94a6"}
                      onChange={(e) =>
                        update(i, (o) => ({ ...o, values: o.values.map((v, x) => (x === j ? { ...v, swatchHex: e.target.value } : v)) }))
                      }
                      className="size-6 cursor-pointer rounded-full border-0 bg-transparent p-0"
                    />
                  )}
                  <input
                    value={val.label}
                    aria-label="Valor"
                    onChange={(e) =>
                      update(i, (o) => ({ ...o, values: o.values.map((v, x) => (x === j ? { ...v, label: e.target.value } : v)) }))
                    }
                    className="w-24 bg-transparent text-sm outline-none"
                    placeholder={opt.isColor ? "Laguna" : "M"}
                    required
                  />
                  <button
                    type="button"
                    aria-label={`Quitar ${val.label}`}
                    onClick={() => update(i, (o) => ({ ...o, values: o.values.filter((_, x) => x !== j) }))}
                    className="grid size-7 place-items-center rounded-full text-marea-suave hover:bg-arena"
                  >
                    ×
                  </button>
                </div>
              ))}
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() =>
                  update(i, (o) => ({ ...o, values: [...o.values, { label: "", swatchHex: o.isColor ? "#1c3d63" : null, key: k() }] }))
                }
              >
                + Valor
              </Button>
            </div>
          </div>
        ))}

        {options.length < 4 && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm text-marea-suave">Agregar:</span>
            {PRESETS.map((p) => (
              <Button key={p.label} type="button" variant="secondary" size="sm" onClick={() => setOptions((all) => [...all, p.option()])}>
                {p.label}
              </Button>
            ))}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-4 border-t border-linea pt-4">
          <SubmitButton>Guardar opciones</SubmitButton>
          <span className="text-sm text-marea-suave">
            {combos} {combos === 1 ? "variante" : "variantes"}. Las que ya existen conservan su stock.
          </span>
        </div>
        <FormMessage state={state} />
      </form>
    </Card>
  );
}
