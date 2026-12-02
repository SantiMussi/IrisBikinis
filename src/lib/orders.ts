/**
 * Reglas puras de pedidos: precios, envío, reservas y vencimiento.
 * No tocan la base: el servicio les pasa una foto del catálogo y aplica el resultado
 * dentro de una transacción. Así se pueden testear sin MySQL.
 */

export const MAX_LINES = 30;
export const MAX_QTY_PER_LINE = 10;

/* ───────────── Pedido de la clienta ───────────── */

export type RequestedLine = { productId: number; variantIds: number[]; quantity: number };

/* ───────────── Foto del catálogo ───────────── */

export type CatalogVariant = { id: number; productId: number; priceOverride: number | null; stock: number; reserved: number; isActive: boolean; label: string };
export type CatalogProduct = {
  id: number;
  name: string;
  kind: string;
  status: string;
  price: number;
  composed: boolean;
  /** Para conjuntos COMPOSED: ids de las partes, en orden. */
  componentIds: number[];
};
export type CatalogSnapshot = {
  products: Map<number, CatalogProduct>;
  variants: Map<number, CatalogVariant>;
};

export type PricedChild = { productId: number; variantId: number; name: string; optionsLabel: string };
export type PricedLine = {
  productId: number;
  /** null en conjuntos COMPOSED: la línea es el conjunto y las partes van en children. */
  variantId: number | null;
  name: string;
  optionsLabel: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  children: PricedChild[];
};

export type LineProblem = { index: number; reason: "unavailable" | "invalid" | "stock"; name?: string; available?: number };

export class PricingError extends Error {
  constructor(public problems: LineProblem[]) {
    super("Hay productos del carrito que cambiaron.");
  }
}

/** Calcula los precios desde el catálogo (nunca desde lo que manda el navegador). */
export function priceCart(lines: RequestedLine[], catalog: CatalogSnapshot): { items: PricedLine[]; subtotal: number } {
  if (!lines.length) throw new PricingError([]);
  if (lines.length > MAX_LINES) throw new PricingError([{ index: MAX_LINES, reason: "invalid" }]);

  const problems: LineProblem[] = [];
  const items: PricedLine[] = [];

  lines.forEach((line, index) => {
    const product = catalog.products.get(line.productId);
    if (!product || product.status !== "ACTIVE") {
      problems.push({ index, reason: "unavailable", name: product?.name });
      return;
    }
    if (!Number.isInteger(line.quantity) || line.quantity < 1 || line.quantity > MAX_QTY_PER_LINE) {
      problems.push({ index, reason: "invalid", name: product.name });
      return;
    }

    if (product.composed) {
      // Una variante por parte, cada una de la parte que corresponde.
      if (line.variantIds.length !== product.componentIds.length) {
        problems.push({ index, reason: "invalid", name: product.name });
        return;
      }
      const children: PricedChild[] = [];
      for (const [i, componentId] of product.componentIds.entries()) {
        const v = catalog.variants.get(line.variantIds[i]!);
        const part = catalog.products.get(componentId);
        if (!v || !part || v.productId !== componentId || !v.isActive || part.status !== "ACTIVE") {
          problems.push({ index, reason: "unavailable", name: product.name });
          return;
        }
        children.push({ productId: componentId, variantId: v.id, name: part.name, optionsLabel: v.label });
      }
      items.push({
        productId: product.id,
        variantId: null,
        name: product.name,
        optionsLabel: children.map((c) => `${c.name}: ${c.optionsLabel}`).join(" / "),
        unitPrice: product.price,
        quantity: line.quantity,
        lineTotal: product.price * line.quantity,
        children,
      });
      return;
    }

    if (line.variantIds.length !== 1) {
      problems.push({ index, reason: "invalid", name: product.name });
      return;
    }
    const v = catalog.variants.get(line.variantIds[0]!);
    if (!v || v.productId !== product.id || !v.isActive) {
      problems.push({ index, reason: "unavailable", name: product.name });
      return;
    }
    const unitPrice = v.priceOverride ?? product.price;
    items.push({
      productId: product.id,
      variantId: v.id,
      name: product.name,
      optionsLabel: v.label,
      unitPrice,
      quantity: line.quantity,
      lineTotal: unitPrice * line.quantity,
      children: [],
    });
  });

  if (problems.length) throw new PricingError(problems);
  const subtotal = items.reduce((acc, i) => acc + i.lineTotal, 0);
  return { items, subtotal };
}

/* ───────────── Reservas ───────────── */

/** Unidades a reservar por variante (las partes de un conjunto cuentan por separado). */
export function reservationNeeds(items: PricedLine[]): Map<number, number> {
  const needs = new Map<number, number>();
  const add = (id: number, qty: number) => needs.set(id, (needs.get(id) ?? 0) + qty);
  for (const item of items) {
    if (item.variantId != null) add(item.variantId, item.quantity);
    for (const c of item.children) add(c.variantId, item.quantity);
  }
  return needs;
}

export type StockRow = { stock: number; reserved: number; isActive: boolean };

/**
 * Verifica que alcance el stock con los valores leídos con FOR UPDATE.
 * Devuelve las variantes que no alcanzan, con cuánto hay disponible.
 */
export function findShortages(needs: Map<number, number>, rows: Map<number, StockRow>): { variantId: number; needed: number; available: number }[] {
  const shortages: { variantId: number; needed: number; available: number }[] = [];
  for (const [variantId, needed] of needs) {
    const row = rows.get(variantId);
    const available = row && row.isActive ? Math.max(row.stock - row.reserved, 0) : 0;
    if (available < needed) shortages.push({ variantId, needed, available });
  }
  return shortages;
}

/* ───────────── Envío ───────────── */

export type ShippingSettings = {
  pickupEnabled: boolean;
  deliveryEnabled: boolean;
  zones: { id: string; name: string; cost: number }[];
  freeShippingFrom: number | null;
};

export type ShippingQuote = { ok: true; cost: number; zoneName: string | null } | { ok: false; error: string };

export function quoteShipping(method: "DELIVERY" | "PICKUP", zoneId: string | null | undefined, subtotal: number, s: ShippingSettings): ShippingQuote {
  if (method === "PICKUP") {
    return s.pickupEnabled ? { ok: true, cost: 0, zoneName: null } : { ok: false, error: "El retiro no está disponible." };
  }
  if (!s.deliveryEnabled) return { ok: false, error: "Los envíos no están disponibles por ahora." };
  const zone = s.zones.find((z) => z.id === zoneId);
  if (!zone) return { ok: false, error: "Elegí la zona de envío." };
  const free = s.freeShippingFrom != null && subtotal >= s.freeShippingFrom;
  return { ok: true, cost: free ? 0 : zone.cost, zoneName: zone.name };
}

/* ───────────── Número y vencimiento ───────────── */

/** Número legible y corto, derivado del id: IB-1001, IB-1002… */
export function orderNumber(id: number) {
  return `IB-${1000 + id}`;
}

export function expiryDate(from: Date, hours: number) {
  return new Date(from.getTime() + hours * 3600_000);
}

export function isExpired(order: { status: string; expiresAt: Date | null }, now: Date) {
  return order.status === "PENDING_PAYMENT" && order.expiresAt != null && order.expiresAt.getTime() <= now.getTime();
}
