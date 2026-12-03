import "server-only";
import { randomBytes, timingSafeEqual } from "node:crypto";
import { and, asc, desc, eq, inArray, isNotNull, lte, sql } from "drizzle-orm";
import { getDb, schema, type DB } from "@/server/db";
import type { OrderStatus } from "@/server/db/enums";
import {
  expiryDate,
  findShortages,
  orderNumber,
  priceCart,
  PricingError,
  quoteShipping,
  reservationNeeds,
  type CatalogSnapshot,
  type RequestedLine,
} from "@/lib/orders";
import type { CheckoutInput } from "@/lib/schemas/checkout";
import { defaultSettings, getSettings } from "@/server/settings";

const { orders, orderItems, orderEvents, paymentProofs, products, variants, variantValues, optionValues, productOptions, setComponents } = schema;

type Tx = Parameters<Parameters<DB["transaction"]>[0]>[0];

export class OrderError extends Error {}
export class StockError extends Error {
  constructor(public items: { name: string; available: number }[]) {
    super("No alcanza el stock.");
  }
}
export { PricingError };

/* ───────────── Foto del catálogo ───────────── */

async function loadSnapshot(tx: Tx, lines: RequestedLine[]): Promise<CatalogSnapshot> {
  const productIds = [...new Set(lines.map((l) => l.productId))];
  const variantIds = [...new Set(lines.flatMap((l) => l.variantIds))];
  if (!productIds.length) return { products: new Map(), variants: new Map() };

  const comps = await tx
    .select({ setId: setComponents.setId, componentId: setComponents.componentId })
    .from(setComponents)
    .where(inArray(setComponents.setId, productIds))
    .orderBy(asc(setComponents.position), asc(setComponents.componentId));
  const allProductIds = [...new Set([...productIds, ...comps.map((c) => c.componentId)])];

  const [prodRows, varRows, labelRows] = await Promise.all([
    tx.select().from(products).where(inArray(products.id, allProductIds)),
    variantIds.length ? tx.select().from(variants).where(inArray(variants.id, variantIds)) : Promise.resolve([]),
    variantIds.length
      ? tx
          .select({ variantId: variantValues.variantId, label: optionValues.label, optPos: productOptions.position })
          .from(variantValues)
          .innerJoin(optionValues, eq(optionValues.id, variantValues.optionValueId))
          .innerJoin(productOptions, eq(productOptions.id, optionValues.optionId))
          .where(inArray(variantValues.variantId, variantIds))
          .orderBy(asc(productOptions.position))
      : Promise.resolve([]),
  ]);

  return {
    products: new Map(
      prodRows.map((p) => [
        p.id,
        {
          id: p.id,
          name: p.name,
          kind: p.kind,
          status: p.status,
          price: p.price,
          composed: p.kind === "SET" && p.setMode === "COMPOSED",
          componentIds: comps.filter((c) => c.setId === p.id).map((c) => c.componentId),
        },
      ]),
    ),
    variants: new Map(
      varRows.map((v) => [
        v.id,
        {
          id: v.id,
          productId: v.productId,
          priceOverride: v.priceOverride,
          stock: v.stock,
          reserved: v.reserved,
          isActive: v.isActive,
          label: labelRows.filter((l) => l.variantId === v.id).map((l) => l.label).join(" · ") || "Único",
        },
      ]),
    ),
  };
}

/* ───────────── Crear ───────────── */

export type CreatedOrder = { id: number; number: string; accessToken: string };

/**
 * Crea el pedido y reserva el stock en una sola transacción. Las variantes se leen con
 * FOR UPDATE: dos compras simultáneas de la última unidad no pueden pasar las dos.
 */
export async function createOrder(input: CheckoutInput, provider: string): Promise<CreatedOrder> {
  const db = getDb();
  const [shipping, orderSettings] = await Promise.all([
    getSettings("shipping").catch(() => defaultSettings("shipping")),
    getSettings("orders").catch(() => defaultSettings("orders")),
  ]);

  // Liberar reservas vencidas antes de mirar el stock (por si el cron viene atrasado).
  await expireOverdueOrders().catch((err) => console.error("[orders] expire", err));

  const accessToken = randomBytes(24).toString("base64url");

  return db.transaction(async (tx) => {
    const snapshot = await loadSnapshot(tx, input.lines);
    const { items, subtotal } = priceCart(input.lines, snapshot);

    const quote = quoteShipping(input.shippingMethod, input.shippingZone, subtotal, shipping);
    if (!quote.ok) throw new OrderError(quote.error);

    const needs = reservationNeeds(items);
    const locked = await tx
      .select({ id: variants.id, stock: variants.stock, reserved: variants.reserved, isActive: variants.isActive, productId: variants.productId })
      .from(variants)
      .where(inArray(variants.id, [...needs.keys()]))
      .orderBy(asc(variants.id)) // mismo orden de bloqueo siempre: evita deadlocks
      .for("update");
    const shortages = findShortages(needs, new Map(locked.map((r) => [r.id, r])));
    if (shortages.length) {
      throw new StockError(
        shortages.map((s) => {
          const v = snapshot.variants.get(s.variantId);
          const p = v ? snapshot.products.get(v.productId) : undefined;
          return { name: `${p?.name ?? "Producto"}${v ? ` (${v.label})` : ""}`, available: s.available };
        }),
      );
    }

    for (const [variantId, qty] of needs) {
      await tx.update(variants).set({ reserved: sql`${variants.reserved} + ${qty}` }).where(eq(variants.id, variantId));
    }

    const now = new Date();
    const total = subtotal + quote.cost;
    const delivery = input.shippingMethod === "DELIVERY";
    const [{ id }] = (await tx
      .insert(orders)
      .values({
        number: `TMP-${randomBytes(6).toString("hex")}`,
        accessToken,
        status: "PENDING_PAYMENT",
        customerName: input.customerName,
        email: input.email,
        phone: input.phone,
        dni: input.dni || null,
        shippingMethod: input.shippingMethod,
        shippingZone: quote.zoneName,
        street: delivery ? input.street : null,
        streetNumber: delivery ? input.streetNumber : null,
        apartment: delivery ? input.apartment || null : null,
        city: delivery ? input.city : null,
        province: delivery ? input.province : null,
        zip: delivery ? input.zip : null,
        customerNotes: input.notes || null,
        subtotal,
        shippingCost: quote.cost,
        total,
        paymentProvider: provider,
        expiresAt: expiryDate(now, orderSettings.reservationHours),
      })
      .$returningId()) as [{ id: number }];
    const number = orderNumber(id);
    await tx.update(orders).set({ number }).where(eq(orders.id, id));

    for (const item of items) {
      const [{ id: parentId }] = (await tx
        .insert(orderItems)
        .values({
          orderId: id,
          productId: item.productId,
          variantId: item.variantId,
          name: item.name.slice(0, 160),
          optionsLabel: item.optionsLabel.slice(0, 200),
          unitPrice: item.unitPrice,
          quantity: item.quantity,
          lineTotal: item.lineTotal,
        })
        .$returningId()) as [{ id: number }];
      if (item.children.length) {
        await tx.insert(orderItems).values(
          item.children.map((c) => ({
            orderId: id,
            parentId,
            productId: c.productId,
            variantId: c.variantId,
            name: c.name.slice(0, 160),
            optionsLabel: c.optionsLabel.slice(0, 200),
            unitPrice: 0,
            quantity: item.quantity,
            lineTotal: 0,
          })),
        );
      }
    }
    await tx.insert(orderEvents).values({ orderId: id, fromStatus: null, toStatus: "PENDING_PAYMENT", actor: "clienta", note: "Pedido creado" });
    return { id, number, accessToken };
  });
}

/* ───────────── Leer ───────────── */

export async function getOrderById(id: number) {
  const db = getDb();
  const [order] = await db.select().from(orders).where(eq(orders.id, id)).limit(1);
  if (!order) return null;
  const [items, proofs, events] = await Promise.all([
    db.select().from(orderItems).where(eq(orderItems.orderId, id)).orderBy(asc(orderItems.id)),
    db.select().from(paymentProofs).where(eq(paymentProofs.orderId, id)).orderBy(asc(paymentProofs.id)),
    db.select().from(orderEvents).where(eq(orderEvents.orderId, id)).orderBy(desc(orderEvents.id)),
  ]);
  return { order, items, proofs, events };
}
export type OrderFull = NonNullable<Awaited<ReturnType<typeof getOrderById>>>;

function safeEqual(a: string, b: string) {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

/** La clienta ve su pedido con el número y el token del link (no hay cuentas). */
export async function getOrderForCustomer(number: string, token: string) {
  if (!/^IB-\d{1,10}$/.test(number) || !token || token.length > 64) return null;
  const [row] = await getDb().select({ id: orders.id, accessToken: orders.accessToken }).from(orders).where(eq(orders.number, number)).limit(1);
  if (!row || !safeEqual(row.accessToken, token)) return null;
  return getOrderById(row.id);
}

/* ───────────── Cambios de estado ───────────── */

/** Unidades por variante de un pedido (en conjuntos, las de las partes). */
async function itemNeeds(tx: Tx, orderId: number) {
  const rows = await tx
    .select({ variantId: orderItems.variantId, quantity: orderItems.quantity })
    .from(orderItems)
    .where(and(eq(orderItems.orderId, orderId), isNotNull(orderItems.variantId)));
  const needs = new Map<number, number>();
  for (const r of rows) needs.set(r.variantId!, (needs.get(r.variantId!) ?? 0) + r.quantity);
  return needs;
}

async function lockVariants(tx: Tx, ids: number[]) {
  if (!ids.length) return new Map<number, { stock: number; reserved: number; isActive: boolean }>();
  const rows = await tx
    .select({ id: variants.id, stock: variants.stock, reserved: variants.reserved, isActive: variants.isActive })
    .from(variants)
    .where(inArray(variants.id, ids))
    .orderBy(asc(variants.id))
    .for("update");
  return new Map(rows.map((r) => [r.id, r]));
}

async function lockOrder(tx: Tx, id: number) {
  const [order] = await tx.select().from(orders).where(eq(orders.id, id)).for("update");
  if (!order) throw new OrderError("El pedido no existe.");
  return order;
}

async function logEvent(tx: Tx, orderId: number, from: OrderStatus | null, to: OrderStatus | null, actor: string, note?: string) {
  await tx.insert(orderEvents).values({ orderId, fromStatus: from, toStatus: to, actor: actor.slice(0, 60), note: note ?? null });
}

/** Libera la reserva de un pedido pendiente (vencido o cancelado). */
async function releaseReservation(tx: Tx, orderId: number) {
  const needs = await itemNeeds(tx, orderId);
  await lockVariants(tx, [...needs.keys()]);
  for (const [variantId, qty] of needs) {
    await tx
      .update(variants)
      .set({ reserved: sql`GREATEST(${variants.reserved} - ${qty}, 0)` })
      .where(eq(variants.id, variantId));
  }
}

/** Vence los pedidos pendientes cuyo plazo pasó. Lo llama el cron y también cada checkout. */
export async function expireOverdueOrders(now = new Date(), limit = 100) {
  const db = getDb();
  const due = await db
    .select({ id: orders.id })
    .from(orders)
    .where(and(eq(orders.status, "PENDING_PAYMENT"), lte(orders.expiresAt, now)))
    .orderBy(asc(orders.expiresAt))
    .limit(limit);
  let expired = 0;
  for (const { id } of due) {
    const done = await db.transaction(async (tx) => {
      const order = await lockOrder(tx, id);
      // Puede haberse pagado entre la consulta y el bloqueo.
      if (order.status !== "PENDING_PAYMENT" || !order.expiresAt || order.expiresAt > now) return false;
      await releaseReservation(tx, id);
      await tx.update(orders).set({ status: "EXPIRED", cancelledAt: now }).where(eq(orders.id, id));
      await logEvent(tx, id, "PENDING_PAYMENT", "EXPIRED", "sistema", "Venció el plazo de pago");
      return true;
    });
    if (done) expired++;
  }
  return expired;
}

/**
 * Marca el pedido como pagado: el stock reservado pasa a descontarse de verdad.
 * Si el pedido ya había vencido (pagó tarde), toma el stock solo si todavía hay.
 */
export async function markOrderPaid(id: number, actor: string) {
  return getDb().transaction(async (tx) => {
    const order = await lockOrder(tx, id);
    if (order.status !== "PENDING_PAYMENT" && order.status !== "EXPIRED") {
      throw new OrderError("Este pedido no está pendiente de pago.");
    }
    const needs = await itemNeeds(tx, id);
    const rows = await lockVariants(tx, [...needs.keys()]);

    if (order.status === "EXPIRED") {
      const shortages = findShortages(needs, rows);
      if (shortages.length) throw new OrderError("El pedido venció y ya no queda stock de algunos productos. Revisalo antes de marcarlo pagado.");
    }
    for (const [variantId, qty] of needs) {
      await tx
        .update(variants)
        .set(
          order.status === "PENDING_PAYMENT"
            ? { stock: sql`GREATEST(${variants.stock} - ${qty}, 0)`, reserved: sql`GREATEST(${variants.reserved} - ${qty}, 0)` }
            : { stock: sql`GREATEST(${variants.stock} - ${qty}, 0)` },
        )
        .where(eq(variants.id, variantId));
    }
    await tx.update(orders).set({ status: "PAID", paidAt: new Date(), cancelledAt: null }).where(eq(orders.id, id));
    await logEvent(tx, id, order.status, "PAID", actor, "Pago confirmado");
    return order;
  });
}

/** Cancela: si estaba pendiente libera la reserva; si estaba pagado, devuelve el stock. */
export async function cancelOrder(id: number, actor: string, note?: string) {
  return getDb().transaction(async (tx) => {
    const order = await lockOrder(tx, id);
    if (order.status === "PENDING_PAYMENT") {
      await releaseReservation(tx, id);
    } else if (order.status === "PAID") {
      const needs = await itemNeeds(tx, id);
      await lockVariants(tx, [...needs.keys()]);
      for (const [variantId, qty] of needs) {
        await tx.update(variants).set({ stock: sql`${variants.stock} + ${qty}` }).where(eq(variants.id, variantId));
      }
    } else if (order.status !== "EXPIRED") {
      throw new OrderError("Un pedido enviado o entregado no se puede cancelar desde acá.");
    }
    await tx.update(orders).set({ status: "CANCELLED", cancelledAt: new Date() }).where(eq(orders.id, id));
    await logEvent(tx, id, order.status, "CANCELLED", actor, note);
    return order;
  });
}

/* ───────────── Comprobantes ───────────── */

export const MAX_PROOFS = 5;

export async function addProofRecord(orderId: number, data: { path: string; originalName: string; mime: string; size: number }) {
  const db = getDb();
  await db.insert(paymentProofs).values({ orderId, ...data, originalName: data.originalName.slice(0, 200) });
  await db.insert(orderEvents).values({ orderId, fromStatus: null, toStatus: null, actor: "clienta", note: "Subió un comprobante" });
}

export async function countProofs(orderId: number) {
  const [row] = await getDb().select({ n: sql<number>`COUNT(*)` }).from(paymentProofs).where(eq(paymentProofs.orderId, orderId));
  return Number(row?.n ?? 0);
}

export async function markOrderShipped(id: number, actor: string, tracking: { number: string; url: string }) {
  return getDb().transaction(async (tx) => {
    const order = await lockOrder(tx, id);
    if (order.status !== "PAID" && order.status !== "SHIPPED") throw new OrderError("Solo se puede enviar un pedido pagado.");
    await tx
      .update(orders)
      .set({ status: "SHIPPED", shippedAt: order.shippedAt ?? new Date(), trackingNumber: tracking.number || null, trackingUrl: tracking.url || null })
      .where(eq(orders.id, id));
    await logEvent(tx, id, order.status, "SHIPPED", actor, tracking.number ? `Seguimiento: ${tracking.number}` : undefined);
    return order;
  });
}

export async function markOrderDelivered(id: number, actor: string) {
  return getDb().transaction(async (tx) => {
    const order = await lockOrder(tx, id);
    if (order.status !== "PAID" && order.status !== "SHIPPED") throw new OrderError("Solo se puede entregar un pedido pagado.");
    await tx.update(orders).set({ status: "DELIVERED", deliveredAt: new Date() }).where(eq(orders.id, id));
    await logEvent(tx, id, order.status, "DELIVERED", actor);
    return order;
  });
}

export async function saveInternalNotes(id: number, notes: string) {
  await getDb().update(orders).set({ internalNotes: notes || null }).where(eq(orders.id, id));
}

/** Últimos pedidos de un mail, para mandarle sus links (la página de seguimiento nunca los muestra). */
export async function listOrdersByEmail(email: string, limit = 10) {
  return getDb()
    .select({ number: orders.number, accessToken: orders.accessToken, status: orders.status, total: orders.total, createdAt: orders.createdAt })
    .from(orders)
    .where(eq(orders.email, email))
    .orderBy(desc(orders.createdAt))
    .limit(limit);
}

/**
 * Borra un pedido del todo (para pedidos de prueba). Si estaba reservado libera la reserva; si ya
 * había descontado stock (pagado, enviado o entregado) lo devuelve solo si `restock`. Devuelve
 * las rutas de los comprobantes para borrar los archivos después de confirmar.
 */
export async function deleteOrder(id: number, restock: boolean) {
  return getDb().transaction(async (tx) => {
    const order = await lockOrder(tx, id);
    if (order.status === "PENDING_PAYMENT") {
      await releaseReservation(tx, id);
    } else if (restock && (order.status === "PAID" || order.status === "SHIPPED" || order.status === "DELIVERED")) {
      const needs = await itemNeeds(tx, id);
      await lockVariants(tx, [...needs.keys()]);
      for (const [variantId, qty] of needs) {
        await tx.update(variants).set({ stock: sql`${variants.stock} + ${qty}` }).where(eq(variants.id, variantId));
      }
    }
    const proofs = await tx.select({ path: paymentProofs.path }).from(paymentProofs).where(eq(paymentProofs.orderId, id));
    // Productos, historial y comprobantes se borran en cascada.
    await tx.delete(orders).where(eq(orders.id, id));
    return { number: order.number, proofPaths: proofs.map((p) => p.path) };
  });
}

/* ───────────── Listado para el panel ───────────── */

export async function listOrdersAdmin({ status, q }: { status: OrderStatus | "ALL"; q: string }) {
  const conds = [];
  if (status !== "ALL") conds.push(eq(orders.status, status));
  if (q) {
    const like = `%${q.replace(/[%_\\]/g, "\\$&")}%`;
    conds.push(sql`(${orders.number} LIKE ${like} OR ${orders.customerName} LIKE ${like} OR ${orders.email} LIKE ${like})`);
  }
  const rows = await getDb()
    .select({
      id: orders.id,
      number: orders.number,
      status: orders.status,
      customerName: orders.customerName,
      total: orders.total,
      shippingMethod: orders.shippingMethod,
      createdAt: orders.createdAt,
      expiresAt: orders.expiresAt,
      proofs: sql<number>`(SELECT COUNT(*) FROM payment_proofs pp WHERE pp.order_id = ${orders.id})`,
    })
    .from(orders)
    .where(conds.length ? and(...conds) : undefined)
    .orderBy(desc(orders.createdAt))
    .limit(200);
  return rows.map((r) => ({ ...r, proofs: Number(r.proofs) }));
}

export async function getProof(id: number) {
  const [row] = await getDb().select().from(paymentProofs).where(eq(paymentProofs.id, id)).limit(1);
  return row ?? null;
}
