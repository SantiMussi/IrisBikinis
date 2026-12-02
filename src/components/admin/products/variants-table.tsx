"use client";

import { useActionState, useState } from "react";
import type { ActionResult } from "@/lib/action-result";
import { formatARS } from "@/lib/money";
import { Card, FormMessage, SubmitButton } from "../ui";

type Row = {
  id: number;
  label: string;
  sku: string | null;
  priceOverride: number | null;
  stock: number;
  reserved: number;
  isActive: boolean;
};

const cell = "h-10 w-full rounded-lg border border-linea bg-white px-3 text-sm outline-none focus:border-marea";

export function VariantsTable({
  action,
  initial,
  basePrice,
  lowStock,
}: {
  action: (prev: ActionResult, formData: FormData) => Promise<ActionResult>;
  initial: Row[];
  basePrice: number;
  lowStock: number;
}) {
  const [state, formAction] = useActionState(action, {});
  const [rows, setRows] = useState(() =>
    initial.map((r) => ({ ...r, sku: r.sku ?? "", price: r.priceOverride?.toString() ?? "", stockText: String(r.stock) })),
  );
  const set = (i: number, patch: Partial<(typeof rows)[number]>) => setRows((all) => all.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  const [bulk, setBulk] = useState("");

  const payload = JSON.stringify(
    rows.map((r) => ({
      id: r.id,
      sku: r.sku,
      priceOverride: r.price.trim() === "" ? null : Number(r.price.replace(/\D/g, "")),
      stock: Number(r.stockText),
      isActive: r.isActive,
    })),
  );
  const totalAvailable = rows.reduce((acc, r) => acc + (r.isActive ? Math.max(Number(r.stockText) - r.reserved, 0) : 0), 0);

  return (
    <Card
      title="Stock y precios"
      description={`Disponible para vender: ${totalAvailable} unidades. Lo reservado está en pedidos que esperan el pago.`}
    >
      <form action={formAction} className="flex flex-col gap-4">
        <input type="hidden" name="rows" value={payload} />

        {rows.length > 1 && (
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <label htmlFor="bulk-stock" className="text-marea-suave">
              Poner el mismo stock a todas:
            </label>
            <input id="bulk-stock" inputMode="numeric" value={bulk} onChange={(e) => setBulk(e.target.value.replace(/\D/g, ""))} className={`${cell} w-24`} />
            <button
              type="button"
              disabled={bulk === ""}
              onClick={() => setRows((all) => all.map((r) => ({ ...r, stockText: String(Math.max(Number(bulk), r.reserved)) })))}
              className="h-10 rounded-full border border-marea px-4 transition hover:bg-arena disabled:opacity-40"
            >
              Aplicar
            </button>
          </div>
        )}

        <div className="overflow-x-auto rounded-xl border border-linea">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="bg-arena/60 text-left text-xs text-marea-suave">
              <tr>
                <th className="px-3 py-2.5 font-medium">Variante</th>
                <th className="px-3 py-2.5 font-medium">Stock</th>
                <th className="px-3 py-2.5 font-medium">Reservado</th>
                <th className="px-3 py-2.5 font-medium">Precio propio</th>
                <th className="px-3 py-2.5 font-medium">SKU</th>
                <th className="px-3 py-2.5 font-medium">Activa</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => {
                const available = Number(r.stockText) - r.reserved;
                const below = Number(r.stockText) < r.reserved;
                return (
                  <tr key={r.id} className={`border-t border-linea ${r.isActive ? "" : "opacity-55"}`}>
                    <td className="px-3 py-2">
                      <div className="flex flex-col">
                        <span className="font-medium">{r.label}</span>
                        {r.isActive && available <= lowStock && (
                          <span className="text-xs text-alerta">{available <= 0 ? "Sin stock" : `Quedan ${available}`}</span>
                        )}
                      </div>
                    </td>
                    <td className="w-28 px-3 py-2">
                      <input
                        aria-label={`Stock de ${r.label}`}
                        inputMode="numeric"
                        value={r.stockText}
                        onChange={(e) => set(i, { stockText: e.target.value.replace(/\D/g, "") })}
                        className={`${cell} ${below ? "border-alerta" : ""}`}
                      />
                    </td>
                    <td className="w-24 px-3 py-2 tabular-nums text-marea-suave">{r.reserved}</td>
                    <td className="w-40 px-3 py-2">
                      <input
                        aria-label={`Precio de ${r.label}`}
                        inputMode="numeric"
                        value={r.price}
                        placeholder={formatARS(basePrice)}
                        onChange={(e) => set(i, { price: e.target.value.replace(/\D/g, "") })}
                        className={cell}
                      />
                    </td>
                    <td className="w-40 px-3 py-2">
                      <input aria-label={`SKU de ${r.label}`} value={r.sku} onChange={(e) => set(i, { sku: e.target.value })} className={cell} />
                    </td>
                    <td className="w-20 px-3 py-2">
                      <input
                        type="checkbox"
                        aria-label={`${r.label} activa`}
                        checked={r.isActive}
                        onChange={(e) => set(i, { isActive: e.target.checked })}
                        className="size-5 accent-laguna-honda"
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-marea-suave">
          El precio propio reemplaza al precio del producto solo para esa variante. Dejalo vacío para usar el general.
        </p>
        <div className="flex flex-wrap items-center gap-4">
          <SubmitButton>Guardar stock</SubmitButton>
        </div>
        <FormMessage state={state} />
      </form>
    </Card>
  );
}
