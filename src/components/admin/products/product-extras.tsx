"use client";

import { useActionState, useState, useTransition } from "react";
import type { ActionResult } from "@/lib/action-result";
import { KIND_LABELS, type ProductKind } from "@/server/db/enums";
import { useConfirm } from "../confirm-dialog";
import { Button, Card, Checkbox, FormMessage, SubmitButton } from "../ui";

/* ───────── Partes de un conjunto armado ───────── */

export function ComponentsPicker({
  action,
  candidates,
  selected,
}: {
  action: (prev: ActionResult, formData: FormData) => Promise<ActionResult>;
  candidates: { id: number; name: string; kind: ProductKind; status: string }[];
  selected: number[];
}) {
  const [state, formAction] = useActionState(action, {});
  const groups = (["TOP", "BOTTOM", "ONE_PIECE", "OTHER"] as const)
    .map((kind) => ({ kind, items: candidates.filter((c) => c.kind === kind) }))
    .filter((g) => g.items.length);

  return (
    <Card
      title="Partes del conjunto"
      description="Elegí el top y la bombacha que lo forman. La clienta va a elegir talle y color de cada parte, y el stock sale de ahí."
    >
      <form action={formAction} className="flex flex-col gap-5">
        {groups.length === 0 ? (
          <p className="text-sm text-marea-suave">Primero creá los productos sueltos (top, bombacha) que forman el conjunto.</p>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2">
            {groups.map((g) => (
              <fieldset key={g.kind} className="flex flex-col gap-2.5">
                <legend className="mb-1 text-sm font-medium">{KIND_LABELS[g.kind]}</legend>
                {g.items.map((c) => (
                  <Checkbox
                    key={c.id}
                    name="componentIds"
                    value={c.id}
                    defaultChecked={selected.includes(c.id)}
                    label={c.status === "ACTIVE" ? c.name : `${c.name} (no publicado)`}
                  />
                ))}
              </fieldset>
            ))}
          </div>
        )}
        <div>
          <SubmitButton>Guardar partes</SubmitButton>
        </div>
        <FormMessage state={state} />
      </form>
    </Card>
  );
}

/* ───────── Guía de talles ───────── */

type Guide = { columns: string[]; rows: string[][] };
const DEFAULT_GUIDE: Guide = {
  columns: ["Talle", "Busto (cm)", "Cintura (cm)", "Cadera (cm)"],
  rows: [
    ["S", "", "", ""],
    ["M", "", "", ""],
    ["L", "", "", ""],
  ],
};

export function SizeGuideEditor({
  action,
  initial,
}: {
  action: (prev: ActionResult, formData: FormData) => Promise<ActionResult>;
  initial: Guide | null;
}) {
  const [state, formAction] = useActionState(action, {});
  const [guide, setGuide] = useState<Guide | null>(initial);
  const cell = "h-9 w-full min-w-20 rounded-lg border border-linea bg-white px-2 text-sm outline-none focus:border-marea";

  const setCell = (g: Guide, r: number, c: number, value: string): Guide => ({
    ...g,
    rows: g.rows.map((row, j) => (j === r ? g.columns.map((_, k) => (k === c ? value : (row[k] ?? ""))) : row)),
  });

  return (
    <Card title="Guía de talles" description="Opcional. Se muestra en la ficha del producto.">
      <form action={formAction} className="flex flex-col gap-4">
        <input type="hidden" name="guide" value={JSON.stringify(guide)} />
        {!guide ? (
          <div>
            <Button type="button" variant="secondary" onClick={() => setGuide(DEFAULT_GUIDE)}>
              Crear tabla de medidas
            </Button>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="text-sm">
                <thead>
                  <tr>
                    {guide.columns.map((c, i) => (
                      <th key={i} className="p-1">
                        <input
                          aria-label={`Columna ${i + 1}`}
                          value={c}
                          onChange={(e) => setGuide({ ...guide, columns: guide.columns.map((x, j) => (j === i ? e.target.value : x)) })}
                          className={`${cell} font-medium`}
                        />
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {guide.rows.map((row, r) => (
                    <tr key={r}>
                      {guide.columns.map((col, c) => (
                        <td key={c} className="p-1">
                          <input
                            aria-label={`Fila ${r + 1}, ${col}`}
                            value={row[c] ?? ""}
                            onChange={(e) => setGuide(setCell(guide, r, c, e.target.value))}
                            className={cell}
                          />
                        </td>
                      ))}
                      <td className="p-1">
                        <button
                          type="button"
                          aria-label={`Quitar fila ${r + 1}`}
                          onClick={() => setGuide({ ...guide, rows: guide.rows.filter((_, j) => j !== r) })}
                          className="grid size-8 place-items-center rounded-full text-marea-suave hover:bg-arena"
                        >
                          ×
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                variant="secondary"
                disabled={guide.rows.length >= 20}
                onClick={() => setGuide({ ...guide, rows: [...guide.rows, guide.columns.map(() => "")] })}
              >
                + Fila
              </Button>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                disabled={guide.columns.length >= 8}
                onClick={() => setGuide({ columns: [...guide.columns, "Medida"], rows: guide.rows.map((r) => [...r, ""]) })}
              >
                + Columna
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                disabled={guide.columns.length <= 1}
                onClick={() => setGuide({ columns: guide.columns.slice(0, -1), rows: guide.rows.map((r) => r.slice(0, -1)) })}
              >
                − Columna
              </Button>
              <Button type="button" size="sm" variant="ghost" onClick={() => setGuide(null)}>
                Sin guía
              </Button>
            </div>
          </>
        )}
        <div>
          <SubmitButton>Guardar guía</SubmitButton>
        </div>
        <FormMessage state={state} />
      </form>
    </Card>
  );
}

/* ───────── Borrar ───────── */

export function DeleteProduct({ action }: { action: () => Promise<void> }) {
  const [pending, start] = useTransition();
  const [confirm, dialog] = useConfirm();
  return (
    <Card title="Borrar producto" description="Si ya se vendió, se archiva en lugar de borrarse, para no perder el historial de pedidos.">
      <div>
        <Button
          type="button"
          variant="danger"
          disabled={pending}
          onClick={async () => {
            const ok = await confirm({
              title: "¿Borrar este producto?",
              message: "Si no tiene ventas se borra junto con sus fotos y no se puede deshacer. Si ya se vendió, queda archivado.",
              confirmLabel: "Sí, borrar",
            });
            if (ok) {
              start(() => action());
            }
          }}
        >
          {pending ? "Borrando…" : "Borrar producto"}
        </Button>
        {dialog}
      </div>
    </Card>
  );
}

/* ───────── Archivado ───────── */

export function ArchivedNotice({ action }: { action: (to: "ACTIVE" | "DRAFT") => Promise<void> }) {
  const [pending, start] = useTransition();
  const [target, setTarget] = useState<"ACTIVE" | "DRAFT" | null>(null);
  const run = (to: "ACTIVE" | "DRAFT") => {
    setTarget(to);
    start(() => action(to));
  };
  return (
    <div role="status" className="flex flex-col gap-4 rounded-2xl border border-concha bg-concha/25 p-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-concha/60 text-alerta" aria-hidden="true">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 7h18v3H3zM5 10v9h14v-9M10 14h4" />
          </svg>
        </span>
        <div className="flex flex-col gap-0.5">
          <span className="font-display text-lg leading-tight">Este producto está archivado</span>
          <span className="text-sm text-marea-suave">No se ve en la tienda. Sus ventas quedan en el historial de pedidos.</span>
        </div>
      </div>
      <div className="flex shrink-0 flex-wrap gap-2">
        <Button type="button" variant="secondary" size="sm" disabled={pending} onClick={() => run("DRAFT")}>
          {pending && target === "DRAFT" ? "Guardando…" : "Pasar a borrador"}
        </Button>
        <Button type="button" size="sm" disabled={pending} onClick={() => run("ACTIVE")}>
          {pending && target === "ACTIVE" ? "Publicando…" : "Desarchivar y publicar"}
        </Button>
      </div>
    </div>
  );
}
