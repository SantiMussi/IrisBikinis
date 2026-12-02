import { describe, expect, it } from "vitest";
import {
  expiryDate,
  findShortages,
  isExpired,
  orderNumber,
  priceCart,
  PricingError,
  quoteShipping,
  reservationNeeds,
  type CatalogProduct,
  type CatalogSnapshot,
  type CatalogVariant,
} from "@/lib/orders";

function snapshot(products: CatalogProduct[], variants: CatalogVariant[]): CatalogSnapshot {
  return { products: new Map(products.map((p) => [p.id, p])), variants: new Map(variants.map((v) => [v.id, v])) };
}

const top: CatalogProduct = { id: 1, name: "Top Caracola", kind: "TOP", status: "ACTIVE", price: 20000, composed: false, componentIds: [] };
const bottom: CatalogProduct = { id: 2, name: "Bombacha Marea", kind: "BOTTOM", status: "ACTIVE", price: 18000, composed: false, componentIds: [] };
const set: CatalogProduct = { id: 3, name: "Conjunto Tortuga", kind: "SET", status: "ACTIVE", price: 34000, composed: true, componentIds: [1, 2] };
const v = (id: number, productId: number, extra: Partial<CatalogVariant> = {}): CatalogVariant => ({
  id,
  productId,
  priceOverride: null,
  stock: 5,
  reserved: 0,
  isActive: true,
  label: `v${id}`,
  ...extra,
});
const catalog = snapshot([top, bottom, set], [v(10, 1), v(11, 1, { priceOverride: 22000 }), v(20, 2)]);

describe("priceCart", () => {
  it("usa el precio de la base y el de la variante si lo tiene", () => {
    const { items, subtotal } = priceCart(
      [
        { productId: 1, variantIds: [10], quantity: 2 },
        { productId: 1, variantIds: [11], quantity: 1 },
      ],
      catalog,
    );
    expect(items.map((i) => i.unitPrice)).toEqual([20000, 22000]);
    expect(subtotal).toBe(62000);
  });

  it("cobra el precio del conjunto y arma las partes", () => {
    const { items, subtotal } = priceCart([{ productId: 3, variantIds: [10, 20], quantity: 1 }], catalog);
    expect(subtotal).toBe(34000);
    expect(items[0]!.children.map((c) => c.variantId)).toEqual([10, 20]);
    expect(items[0]!.variantId).toBeNull();
  });

  it("rechaza variantes de otro producto o partes cambiadas de lugar", () => {
    expect(() => priceCart([{ productId: 1, variantIds: [20], quantity: 1 }], catalog)).toThrow(PricingError);
    expect(() => priceCart([{ productId: 3, variantIds: [20, 10], quantity: 1 }], catalog)).toThrow(PricingError);
  });

  it("rechaza productos no publicados, variantes inactivas y cantidades inválidas", () => {
    const c = snapshot([{ ...top, status: "DRAFT" }, bottom], [v(10, 1), v(20, 2, { isActive: false })]);
    expect(() => priceCart([{ productId: 1, variantIds: [10], quantity: 1 }], c)).toThrow(PricingError);
    expect(() => priceCart([{ productId: 2, variantIds: [20], quantity: 1 }], c)).toThrow(PricingError);
    for (const quantity of [0, -1, 1.5, 11]) {
      expect(() => priceCart([{ productId: 1, variantIds: [10], quantity }], catalog)).toThrow(PricingError);
    }
  });

  it("rechaza un carrito vacío", () => {
    expect(() => priceCart([], catalog)).toThrow(PricingError);
  });
});

describe("reservas", () => {
  it("suma las necesidades por variante, incluidas las partes de conjuntos", () => {
    const { items } = priceCart(
      [
        { productId: 1, variantIds: [10], quantity: 2 },
        { productId: 3, variantIds: [10, 20], quantity: 1 },
      ],
      catalog,
    );
    expect([...reservationNeeds(items)]).toEqual([
      [10, 3],
      [20, 1],
    ]);
  });

  it("detecta faltantes contando lo ya reservado", () => {
    const needs = new Map([
      [10, 3],
      [20, 1],
    ]);
    const rows = new Map([
      [10, { stock: 5, reserved: 3, isActive: true }],
      [20, { stock: 1, reserved: 0, isActive: true }],
    ]);
    expect(findShortages(needs, rows)).toEqual([{ variantId: 10, needed: 3, available: 2 }]);
  });

  it("trata como sin stock a las variantes inactivas o borradas", () => {
    const needs = new Map([
      [10, 1],
      [99, 1],
    ]);
    const rows = new Map([[10, { stock: 5, reserved: 0, isActive: false }]]);
    expect(findShortages(needs, rows).map((s) => s.variantId)).toEqual([10, 99]);
  });

  it("nunca da disponible negativo aunque reserved supere al stock", () => {
    const rows = new Map([[10, { stock: 1, reserved: 4, isActive: true }]]);
    expect(findShortages(new Map([[10, 1]]), rows)[0]!.available).toBe(0);
  });
});

describe("envío", () => {
  const s = { pickupEnabled: true, deliveryEnabled: true, zones: [{ id: "caba", name: "CABA", cost: 5000 }], freeShippingFrom: 60000 };
  it("retiro gratis y envío según zona", () => {
    expect(quoteShipping("PICKUP", null, 1000, s)).toEqual({ ok: true, cost: 0, zoneName: null });
    expect(quoteShipping("DELIVERY", "caba", 1000, s)).toEqual({ ok: true, cost: 5000, zoneName: "CABA" });
  });
  it("envío gratis desde el monto configurado", () => {
    expect(quoteShipping("DELIVERY", "caba", 60000, s)).toMatchObject({ ok: true, cost: 0 });
  });
  it("rechaza zonas inexistentes y métodos deshabilitados", () => {
    expect(quoteShipping("DELIVERY", "marte", 1000, s).ok).toBe(false);
    expect(quoteShipping("PICKUP", null, 1000, { ...s, pickupEnabled: false }).ok).toBe(false);
    expect(quoteShipping("DELIVERY", "caba", 1000, { ...s, deliveryEnabled: false }).ok).toBe(false);
  });
});

describe("vencimiento", () => {
  const created = new Date("2026-12-01T12:00:00Z");
  const expiresAt = expiryDate(created, 48);
  it("vence a las horas configuradas", () => {
    expect(expiresAt.toISOString()).toBe("2026-12-03T12:00:00.000Z");
  });
  it("solo vencen los pedidos pendientes cuyo plazo pasó", () => {
    expect(isExpired({ status: "PENDING_PAYMENT", expiresAt }, new Date("2026-12-03T11:59:59Z"))).toBe(false);
    expect(isExpired({ status: "PENDING_PAYMENT", expiresAt }, new Date("2026-12-03T12:00:00Z"))).toBe(true);
    expect(isExpired({ status: "PAID", expiresAt }, new Date("2027-01-01T00:00:00Z"))).toBe(false);
  });
});

it("número de pedido legible", () => {
  expect(orderNumber(1)).toBe("IB-1001");
});
