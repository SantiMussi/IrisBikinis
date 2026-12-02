import "server-only";
import { and, asc, desc, eq, gte, inArray, sql } from "drizzle-orm";
import { getDb, schema } from "@/server/db";

const { orders, variants, products, variantValues, optionValues, productOptions, paymentProofs } = schema;

const PAID_STATES = ["PAID", "SHIPPED", "DELIVERED"] as const;

/** Inicio de mes en Argentina (UTC-3), expresado en UTC. */
function monthStartAR(now = new Date()) {
  const ar = new Date(now.getTime() - 3 * 3600_000);
  return new Date(Date.UTC(ar.getUTCFullYear(), ar.getUTCMonth(), 1, 3));
}

export async function getDashboard(lowStockThreshold: number) {
  const db = getDb();
  const monthStart = monthStartAR();
  const last30 = new Date(Date.now() - 30 * 86400_000);

  const [[month], [pending], [toShip], withProof, lowStock, recent, daily] = await Promise.all([
    db
      .select({ total: sql<number>`COALESCE(SUM(${orders.total}), 0)`, count: sql<number>`COUNT(*)` })
      .from(orders)
      .where(and(inArray(orders.status, [...PAID_STATES]), gte(orders.paidAt, monthStart))),
    db
      .select({ total: sql<number>`COALESCE(SUM(${orders.total}), 0)`, count: sql<number>`COUNT(*)` })
      .from(orders)
      .where(eq(orders.status, "PENDING_PAYMENT")),
    db.select({ count: sql<number>`COUNT(*)` }).from(orders).where(eq(orders.status, "PAID")),
    db
      .selectDistinct({ id: orders.id, number: orders.number, customerName: orders.customerName, total: orders.total })
      .from(orders)
      .innerJoin(paymentProofs, eq(paymentProofs.orderId, orders.id))
      .where(eq(orders.status, "PENDING_PAYMENT"))
      .orderBy(asc(orders.id))
      .limit(10),
    db
      .select({
        variantId: variants.id,
        productId: products.id,
        name: products.name,
        available: sql<number>`GREATEST(${variants.stock} - ${variants.reserved}, 0)`,
        label: sql<string>`(SELECT GROUP_CONCAT(ov.label ORDER BY po.position SEPARATOR ' · ')
            FROM ${variantValues} vv JOIN ${optionValues} ov ON ov.id = vv.option_value_id
            JOIN ${productOptions} po ON po.id = ov.option_id WHERE vv.variant_id = ${variants.id})`,
      })
      .from(variants)
      .innerJoin(products, eq(products.id, variants.productId))
      .where(and(eq(products.status, "ACTIVE"), eq(variants.isActive, true), sql`${variants.stock} - ${variants.reserved} <= ${lowStockThreshold}`))
      .orderBy(sql`${variants.stock} - ${variants.reserved}`, asc(products.name))
      .limit(20),
    db
      .select({ id: orders.id, number: orders.number, status: orders.status, customerName: orders.customerName, total: orders.total, createdAt: orders.createdAt })
      .from(orders)
      .orderBy(desc(orders.createdAt))
      .limit(8),
    db
      .select({
        day: sql<string>`DATE(CONVERT_TZ(${orders.paidAt}, '+00:00', '-03:00'))`,
        total: sql<number>`SUM(${orders.total})`,
      })
      .from(orders)
      .where(and(inArray(orders.status, [...PAID_STATES]), gte(orders.paidAt, last30)))
      .groupBy(sql`1`)
      .orderBy(sql`1`),
  ]);

  // Serie de 30 días completa (los días sin ventas en 0).
  const byDay = new Map(daily.map((d) => [String(d.day).slice(0, 10), Number(d.total)]));
  const series = Array.from({ length: 30 }, (_, i) => {
    const d = new Date(Date.now() - 3 * 3600_000 - (29 - i) * 86400_000);
    const key = d.toISOString().slice(0, 10);
    return { day: key, total: byDay.get(key) ?? 0 };
  });

  return {
    month: { total: Number(month?.total ?? 0), count: Number(month?.count ?? 0) },
    pending: { total: Number(pending?.total ?? 0), count: Number(pending?.count ?? 0) },
    toShip: Number(toShip?.count ?? 0),
    withProof,
    lowStock: lowStock.map((r) => ({ ...r, available: Number(r.available) })),
    recent,
    series,
  };
}
