import "server-only";
import { and, asc, desc, eq, gte, inArray, lte, sql, type SQL } from "drizzle-orm";
import { getDb, schema } from "@/server/db";
import type { ProductKind } from "@/server/db/enums";

const { products, productOptions, optionValues, variants, variantValues, productImages, categories, collections, setComponents } =
  schema;

/** Si la base no responde (por ejemplo, antes de migrar), la tienda muestra estados vacíos en vez de romperse. */
async function safe<T>(fn: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    console.error("[catalog]", err);
    return fallback;
  }
}

/* ───────────── Tarjetas ───────────── */

export type ProductCard = {
  id: number;
  slug: string;
  name: string;
  kind: ProductKind;
  price: number;
  maxPrice: number;
  compareAtPrice: number | null;
  isNew: boolean;
  images: { path: string; alt: string; width: number; height: number }[];
  colors: { label: string; hex: string | null }[];
  soldOut: boolean;
};

async function hydrateCards(rows: (typeof products.$inferSelect)[]): Promise<ProductCard[]> {
  if (!rows.length) return [];
  const db = getDb();
  const ids = rows.map((r) => r.id);
  const composedIds = rows.filter((r) => r.kind === "SET" && r.setMode === "COMPOSED").map((r) => r.id);

  const [imgs, colorRows, stockRows, compStock] = await Promise.all([
    db
      .select({ productId: productImages.productId, path: productImages.path, alt: productImages.alt, width: productImages.width, height: productImages.height })
      .from(productImages)
      .where(inArray(productImages.productId, ids))
      .orderBy(asc(productImages.position), asc(productImages.id)),
    db
      .select({ productId: productOptions.productId, label: optionValues.label, hex: optionValues.swatchHex })
      .from(optionValues)
      .innerJoin(productOptions, eq(productOptions.id, optionValues.optionId))
      .where(and(inArray(productOptions.productId, ids), eq(productOptions.isColor, true)))
      .orderBy(asc(optionValues.position)),
    db
      .select({
        productId: variants.productId,
        available: sql<number>`SUM(GREATEST(${variants.stock} - ${variants.reserved}, 0))`,
        minPrice: sql<number | null>`MIN(${variants.priceOverride})`,
        maxPrice: sql<number | null>`MAX(${variants.priceOverride})`,
      })
      .from(variants)
      .where(and(inArray(variants.productId, ids), eq(variants.isActive, true)))
      .groupBy(variants.productId),
    composedIds.length
      ? db
          .select({
            setId: setComponents.setId,
            componentId: setComponents.componentId,
            available: sql<number>`COALESCE((SELECT SUM(GREATEST(v.stock - v.reserved, 0)) FROM variants v WHERE v.product_id = ${setComponents.componentId} AND v.is_active = 1), 0)`,
          })
          .from(setComponents)
          .where(inArray(setComponents.setId, composedIds))
      : Promise.resolve([]),
  ]);

  return rows.map((p) => {
    const stock = stockRows.find((s) => s.productId === p.id);
    const composed = composedIds.includes(p.id);
    const comps = compStock.filter((c) => c.setId === p.id);
    const soldOut = composed ? comps.length === 0 || comps.some((c) => Number(c.available) <= 0) : Number(stock?.available ?? 0) <= 0;
    const overrides = [stock?.minPrice, stock?.maxPrice].filter((v): v is number => v != null).map(Number);
    return {
      id: p.id,
      slug: p.slug,
      name: p.name,
      kind: p.kind,
      price: Math.min(p.price, ...overrides),
      maxPrice: Math.max(p.price, ...overrides),
      compareAtPrice: p.compareAtPrice,
      isNew: p.isNew,
      images: imgs.filter((i) => i.productId === p.id).slice(0, 2),
      colors: colorRows.filter((c) => c.productId === p.id).map((c) => ({ label: c.label, hex: c.hex })),
      soldOut,
    };
  });
}

/* ───────────── Listados ───────────── */

export const SORTS = {
  destacados: "Destacados",
  nuevos: "Novedades",
  "precio-asc": "Menor precio",
  "precio-desc": "Mayor precio",
} as const;
export type SortKey = keyof typeof SORTS;

export type CatalogFilters = {
  categorySlug?: string;
  collectionSlug?: string;
  kind?: ProductKind;
  size?: string;
  color?: string;
  minPrice?: number;
  maxPrice?: number;
  sort?: SortKey;
};

export async function listProducts(filters: CatalogFilters = {}, limit = 60): Promise<ProductCard[]> {
  return safe(async () => {
    const db = getDb();
    const conds: SQL[] = [eq(products.status, "ACTIVE")];

    if (filters.categorySlug) {
      conds.push(sql`${products.categoryId} = (SELECT c.id FROM categories c WHERE c.slug = ${filters.categorySlug} AND c.is_active = 1)`);
    }
    if (filters.collectionSlug) {
      conds.push(
        sql`EXISTS (SELECT 1 FROM product_collections pc JOIN collections co ON co.id = pc.collection_id
             WHERE pc.product_id = ${products.id} AND co.slug = ${filters.collectionSlug} AND co.is_active = 1)`,
      );
    }
    if (filters.kind) conds.push(eq(products.kind, filters.kind));
    if (filters.minPrice != null) conds.push(gte(products.price, filters.minPrice));
    if (filters.maxPrice != null) conds.push(lte(products.price, filters.maxPrice));

    // Talle y color: hay al menos una variante con stock disponible con ese valor (en el producto o en sus partes).
    const valueFilter = (label: string, isColor: boolean) => sql`EXISTS (
      SELECT 1 FROM variants v
        JOIN variant_values vv ON vv.variant_id = v.id
        JOIN option_values ov ON ov.id = vv.option_value_id
        JOIN product_options po ON po.id = ov.option_id
      WHERE v.is_active = 1 AND v.stock > v.reserved AND ov.label = ${label} AND po.is_color = ${isColor ? 1 : 0}
        AND (v.product_id = ${products.id}
             OR v.product_id IN (SELECT sc.component_id FROM set_components sc WHERE sc.set_id = ${products.id}))
    )`;
    if (filters.size) conds.push(valueFilter(filters.size, false));
    if (filters.color) conds.push(valueFilter(filters.color, true));

    const order =
      filters.sort === "precio-asc"
        ? [asc(products.price)]
        : filters.sort === "precio-desc"
          ? [desc(products.price)]
          : filters.sort === "nuevos"
            ? [desc(products.createdAt)]
            : [desc(products.isFeatured), asc(products.position), desc(products.createdAt)];

    const rows = await db.select().from(products).where(and(...conds)).orderBy(...order).limit(limit);
    return hydrateCards(rows);
  }, []);
}

/** Talles y colores disponibles en el catálogo publicado, para los filtros. */
export async function getFacets() {
  return safe(
    async () => {
      const rows = await getDb()
        .selectDistinct({ label: optionValues.label, hex: optionValues.swatchHex, isColor: productOptions.isColor, position: optionValues.position })
        .from(optionValues)
        .innerJoin(productOptions, eq(productOptions.id, optionValues.optionId))
        .innerJoin(products, eq(products.id, productOptions.productId))
        .where(eq(products.status, "ACTIVE"))
        .orderBy(asc(optionValues.position));
      const sizes = [...new Set(rows.filter((r) => !r.isColor).map((r) => r.label))];
      const colorMap = new Map<string, string | null>();
      for (const r of rows.filter((r) => r.isColor)) if (!colorMap.has(r.label)) colorMap.set(r.label, r.hex);
      return { sizes, colors: [...colorMap].map(([label, hex]) => ({ label, hex })) };
    },
    { sizes: [] as string[], colors: [] as { label: string; hex: string | null }[] },
  );
}

export async function listStoreCategories() {
  return safe(
    () =>
      getDb()
        .select({ slug: categories.slug, name: categories.name, description: categories.description })
        .from(categories)
        .where(eq(categories.isActive, true))
        .orderBy(asc(categories.position), asc(categories.name)),
    [],
  );
}

export async function getCategory(slug: string) {
  return safe(async () => {
    const [c] = await getDb()
      .select({ slug: categories.slug, name: categories.name, description: categories.description })
      .from(categories)
      .where(and(eq(categories.slug, slug), eq(categories.isActive, true)))
      .limit(1);
    return c ?? null;
  }, null);
}

export async function listStoreCollections(onlyFeatured = false) {
  return safe(
    () =>
      getDb()
        .select({ slug: collections.slug, name: collections.name, description: collections.description, imagePath: collections.imagePath })
        .from(collections)
        .where(onlyFeatured ? and(eq(collections.isActive, true), eq(collections.isFeatured, true)) : eq(collections.isActive, true))
        .orderBy(asc(collections.position), asc(collections.name)),
    [],
  );
}

export async function getCollection(slug: string) {
  return safe(async () => {
    const [c] = await getDb()
      .select({ slug: collections.slug, name: collections.name, description: collections.description, imagePath: collections.imagePath })
      .from(collections)
      .where(and(eq(collections.slug, slug), eq(collections.isActive, true)))
      .limit(1);
    return c ?? null;
  }, null);
}

/* ───────────── Ficha de producto ───────────── */

export type PublicOption = { id: number; name: string; isColor: boolean; values: { id: number; label: string; hex: string | null }[] };
export type PublicVariant = { id: number; valueIds: number[]; price: number; available: number };
export type PurchasablePart = {
  productId: number;
  name: string;
  kind: ProductKind;
  basePrice: number;
  options: PublicOption[];
  variants: PublicVariant[];
};

async function loadPurchasable(productIds: number[]): Promise<Map<number, Omit<PurchasablePart, "name" | "kind" | "basePrice">>> {
  const db = getDb();
  const result = new Map<number, Omit<PurchasablePart, "name" | "kind" | "basePrice">>();
  if (!productIds.length) return result;
  const [opts, vals, vars, links, prods] = await Promise.all([
    db.select().from(productOptions).where(inArray(productOptions.productId, productIds)).orderBy(asc(productOptions.position)),
    db
      .select({ id: optionValues.id, optionId: optionValues.optionId, label: optionValues.label, hex: optionValues.swatchHex })
      .from(optionValues)
      .innerJoin(productOptions, eq(productOptions.id, optionValues.optionId))
      .where(inArray(productOptions.productId, productIds))
      .orderBy(asc(optionValues.position)),
    db
      .select()
      .from(variants)
      .where(and(inArray(variants.productId, productIds), eq(variants.isActive, true))),
    db
      .select({ variantId: variantValues.variantId, optionValueId: variantValues.optionValueId })
      .from(variantValues)
      .innerJoin(variants, eq(variants.id, variantValues.variantId))
      .where(inArray(variants.productId, productIds)),
    db.select({ id: products.id, price: products.price }).from(products).where(inArray(products.id, productIds)),
  ]);
  for (const pid of productIds) {
    const base = prods.find((p) => p.id === pid)?.price ?? 0;
    result.set(pid, {
      productId: pid,
      options: opts
        .filter((o) => o.productId === pid)
        .map((o) => ({ id: o.id, name: o.name, isColor: o.isColor, values: vals.filter((v) => v.optionId === o.id).map((v) => ({ id: v.id, label: v.label, hex: v.hex })) })),
      variants: vars
        .filter((v) => v.productId === pid)
        .map((v) => ({
          id: v.id,
          valueIds: links.filter((l) => l.variantId === v.id).map((l) => l.optionValueId),
          price: v.priceOverride ?? base,
          available: Math.max(v.stock - v.reserved, 0),
        })),
    });
  }
  return result;
}

export async function getProductBySlug(slug: string) {
  return safe(async () => {
    const db = getDb();
    const [p] = await db
      .select()
      .from(products)
      .where(and(eq(products.slug, slug), eq(products.status, "ACTIVE")))
      .limit(1);
    if (!p) return null;

    const composed = p.kind === "SET" && p.setMode === "COMPOSED";
    const comps = composed
      ? await db
          .select({ id: products.id, name: products.name, kind: products.kind, price: products.price })
          .from(setComponents)
          .innerJoin(products, eq(products.id, setComponents.componentId))
          .where(eq(setComponents.setId, p.id))
          .orderBy(asc(setComponents.position))
      : [];

    const [images, category, purchasable] = await Promise.all([
      db
        .select({ path: productImages.path, alt: productImages.alt, width: productImages.width, height: productImages.height, optionValueId: productImages.optionValueId })
        .from(productImages)
        .where(eq(productImages.productId, p.id))
        .orderBy(asc(productImages.position), asc(productImages.id)),
      p.categoryId
        ? db.select({ slug: categories.slug, name: categories.name }).from(categories).where(eq(categories.id, p.categoryId)).limit(1)
        : Promise.resolve([]),
      loadPurchasable(composed ? comps.map((c) => c.id) : [p.id]),
    ]);

    const parts: PurchasablePart[] = composed
      ? comps.map((c) => ({ ...purchasable.get(c.id)!, name: c.name, kind: c.kind, basePrice: c.price }))
      : [{ ...purchasable.get(p.id)!, name: p.name, kind: p.kind, basePrice: p.price }];

    return {
      product: {
        id: p.id,
        slug: p.slug,
        name: p.name,
        kind: p.kind,
        composed,
        price: p.price,
        compareAtPrice: p.compareAtPrice,
        description: p.description,
        details: p.details,
        sizeGuide: p.sizeGuide,
        seoTitle: p.seoTitle,
        seoDescription: p.seoDescription,
        isNew: p.isNew,
        categoryId: p.categoryId,
        updatedAt: p.updatedAt,
      },
      category: category[0] ?? null,
      images,
      parts,
    };
  }, null);
}

export type ProductDetail = NonNullable<Awaited<ReturnType<typeof getProductBySlug>>>;

/** Stock disponible actualizado, para refrescar la ficha sin recargar la página. */
export async function getAvailability(productId: number) {
  return safe(async () => {
    const db = getDb();
    const comps = await db.select({ id: setComponents.componentId }).from(setComponents).where(eq(setComponents.setId, productId));
    const ids = comps.length ? comps.map((c) => c.id) : [productId];
    const rows = await db
      .select({ id: variants.id, stock: variants.stock, reserved: variants.reserved })
      .from(variants)
      .innerJoin(products, eq(products.id, variants.productId))
      .where(and(inArray(variants.productId, ids), eq(variants.isActive, true), eq(products.status, "ACTIVE")));
    return Object.fromEntries(rows.map((r) => [r.id, Math.max(r.stock - r.reserved, 0)])) as Record<number, number>;
  }, {} as Record<number, number>);
}

export async function listRelated(product: { id: number; categoryId: number | null }, limit = 4) {
  return safe(async () => {
    const db = getDb();
    const sameCategory = product.categoryId
      ? await db
          .select()
          .from(products)
          .where(and(eq(products.status, "ACTIVE"), eq(products.categoryId, product.categoryId), sql`${products.id} <> ${product.id}`))
          .orderBy(desc(products.isFeatured), desc(products.createdAt))
          .limit(limit)
      : [];
    let rows = sameCategory;
    if (rows.length < limit) {
      const exclude = [product.id, ...rows.map((r) => r.id)];
      const more = await db
        .select()
        .from(products)
        .where(and(eq(products.status, "ACTIVE"), sql`${products.id} NOT IN (${sql.join(exclude.map((id) => sql`${id}`), sql`, `)})`))
        .orderBy(desc(products.createdAt))
        .limit(limit - rows.length);
      rows = [...rows, ...more];
    }
    return hydrateCards(rows);
  }, []);
}

/** Para el sitemap (Fase 5). */
export async function listActiveSlugs() {
  return safe(
    () => getDb().select({ slug: products.slug, updatedAt: products.updatedAt }).from(products).where(eq(products.status, "ACTIVE")),
    [],
  );
}

