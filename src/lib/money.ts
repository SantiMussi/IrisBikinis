const ars = new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 });

/** Montos en pesos enteros → "$ 24.900". */
export function formatARS(amount: number): string {
  if (!Number.isInteger(amount)) throw new Error(`Monto no entero: ${amount}`);
  return ars.format(amount).replace(/\s/g, " ");
}

/** "24.900" / "24900" / "$ 24.900" → 24900. Devuelve null si no es un entero válido. */
export function parseARS(input: string): number | null {
  const digits = input.replace(/[^\d]/g, "");
  if (!digits) return null;
  const n = Number(digits);
  return Number.isSafeInteger(n) ? n : null;
}
