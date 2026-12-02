/** Lógica pura de variantes: sin DB, para poder testearla. */

export type OptionInput = { id: number; values: { id: number }[] };

/** Producto cartesiano de los valores de cada opción. Sin opciones → una sola combinación vacía. */
export function combinations(options: OptionInput[]): number[][] {
  return options.reduce<number[][]>(
    (acc, opt) => acc.flatMap((combo) => opt.values.map((v) => [...combo, v.id])),
    [[]],
  ).filter((combo) => combo.length === options.length);
}

export function comboKey(valueIds: number[]): string {
  return [...valueIds].sort((a, b) => a - b).join("-");
}

export type ExistingVariant = { id: number; valueIds: number[]; reserved: number };

export type VariantPlan = {
  /** Combinaciones nuevas a crear. */
  create: number[][];
  /** Variantes que siguen siendo válidas. */
  keep: number[];
  /** Variantes que ya no corresponden y se pueden borrar. */
  remove: number[];
  /** Ya no corresponden pero tienen unidades reservadas: se desactivan en vez de borrarse. */
  deactivate: number[];
};

/** Compara las combinaciones deseadas con las variantes existentes, conservando stock y SKU de las que siguen. */
export function planVariants(options: OptionInput[], existing: ExistingVariant[]): VariantPlan {
  const wanted = combinations(options);
  const wantedKeys = new Set(wanted.map(comboKey));
  const byKey = new Map<string, ExistingVariant>();
  const plan: VariantPlan = { create: [], keep: [], remove: [], deactivate: [] };

  for (const v of existing) {
    const key = comboKey(v.valueIds);
    if (wantedKeys.has(key) && !byKey.has(key)) {
      byKey.set(key, v);
      plan.keep.push(v.id);
    } else if (v.reserved > 0) {
      plan.deactivate.push(v.id);
    } else {
      plan.remove.push(v.id);
    }
  }
  for (const combo of wanted) {
    if (!byKey.has(comboKey(combo))) plan.create.push(combo);
  }
  return plan;
}

/** El stock nunca puede quedar por debajo de lo reservado por pedidos pendientes. */
export function validateStock(stock: number, reserved: number): string | null {
  if (!Number.isInteger(stock) || stock < 0) return "El stock tiene que ser un número entero positivo.";
  if (stock < reserved) return `Hay ${reserved} unidades reservadas por pedidos pendientes: el stock no puede ser menor.`;
  return null;
}
