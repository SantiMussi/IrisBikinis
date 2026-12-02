import "server-only";
import { and, asc, desc, eq, inArray, like, ne, or, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import type { OptionsInput, ProductInput, VariantRowInput } from "@/lib/schemas/catalog";
import { slugify } from "@/lib/slug";
import { planVariants, validateStock } from "@/lib/variants";
import { getDb, schema, type DB } from "@/server/db";
import type { ProductStatus } from "@/server/db/enums";
import { deleteStored, storeImage } from "@/server/storage";

const {
  products,
  productOptions,
  optionValues,
  variants,
  variantValues,
  productImages,
  productCollections,
  setComponents,
  categories,
  collections,
  orderItems,
} = schema;

type Tx = Parameters<Parameters<DB["transaction"]>[0]>[0];

export class CatalogError extends Error {}

/** Borra la caché de la tienda pública después de cualquier cambio del catálogo. */
export function revalidateStore() {
  revalidatePath("/", "layout");
}

/* ───────────── Slugs ───────────── */

async function uniqueSlug(
  db: DB | Tx,
  table: typeof products | typeof categories | typeof collections,
  base: string,
  excludeId?: number,
) {
  const root = slugify(base) || "item";
  for (let i = 1; i < 200; i++) {
    const candidate = i === 1 ? root : `${root}-${i}`;
    const where = excludeId ? and(eq(table.slug, candidate), ne(table.id, excludeId)) : eq(table.slug, candidate);
    const [hit] = await db.select({ id: table.id }).from(table).where(where).limit(1);
    if (!hit) return candidate;
  }
  throw new CatalogError("No se pudo generar una URL única.");
}

/* ───────────── Productos ───────────── */

export async function listProductsAdmin(filters: { q?: string; status?: ProductStatus | "ALL" }) {
  const db = getDb();
  const conds = [];
  if (filters.status && filters.status !== "ALL") conds.push(eq(products.status, filters.status));
  if (filters.q) {
    const q = `%${filters.q.replace(/[%_]/g, "")}%`;
    conds.push(or(like(products.name, q), like(products.slug, q)));
  }

  const rows = await db
    .select({
      id: products.id,
      name: products.name,
      slug: products.slug,
      kind: products.kind,
      status: products.status,
      setMode: products.setMode,
      price: products.price,
      categoryName: categories.name,
      updatedAt: products.updatedAt,
      stock: sql<number>`COALESCE((SELECT SUM(v.stock - v.reserved) FROM variants v WHERE v.product_id = ${products.id} AND v.is_active = 1), 0)`,
      variantCount: sql<number>`(SELECT COUNT(*) FROM variants v WHERE v.product_id = ${products.id})`,
      imagePath: sql<string | null>`(SELECT pi.path FROM product_images pi WHERE pi.product_id = ${products.id} ORDER BY pi.position, pi.id LIMIT 1)`,
    })
    .from(products)
    .leftJoin(categories, eq(categories.id, products.categoryId))
    .where(conds.length ? and(...conds) : undefined)
    .orderBy(asc(products.position), desc(products.updatedAt));

  return rows.map((r) => ({ ...r, stock: Number(r.stock), variantCount: Number(r.variantCount) }));
}

export async function getProductForEdit(id: number) {
  const db = getDb();
  const [product] = await db.select().from(products).where(eq(products.id, id)).limit(1);
  if (!product) return null;

  const [opts, vals, vars, links, images, cols, comps] = await Promise.all([
    db.select().from(productOptions).where(eq(productOptions.productId, id)).orderBy(asc(productOptions.position)),
    db
      .select({
        id: optionValues.id,
        optionId: optionValues.optionId,
        label: optionValues.label,
        swatchHex: optionValues.swatchHex,
        position: optionValues.position,
      })
      .from(optionValues)
      .innerJoin(productOptions, eq(productOptions.id, optionValues.optionId))
      .where(eq(productOptions.productId, id))
      .orderBy(asc(optionValues.position)),
    db.select().from(variants).where(eq(variants.productId, id)).orderBy(asc(variants.position), asc(variants.id)),
    db
      .select({ variantId: variantValues.variantId, optionValueId: variantValues.optionValueId })
      .from(variantValues)
      .innerJoin(variants, eq(variants.id, variantValues.variantId))
      .where(eq(variants.productId, id)),
    db.select().from(productImages).where(eq(productImages.productId, id)).orderBy(asc(productImages.position), asc(productImages.id)),
    db.select({ collectionId: productCollections.collectionId }).from(productCollections).where(eq(productCollections.productId, id)),
    db
      .select({ id: products.id, name: products.name, kind: products.kind })
      .from(setComponents)
      .innerJoin(products, eq(products.id, setComponents.componentId))
      .where(eq(setComponents.setId, id))
      .orderBy(asc(setComponents.position)),
  ]);

  const options = opts.map((o) => ({ ...o, values: vals.filter((v) => v.optionId === o.id) }));
  const valueLabel = new Map(vals.map((v) => [v.id, v.label]));
  const optionOrder = new Map(opts.map((o, i) => [o.id, i]));
  const valueOption = new Map(vals.map((v) => [v.id, v.optionId]));

  const variantRows = vars.map((v) => {
    const valueIds = links
      .filter((l) => l.variantId === v.id)
      .map((l) => l.optionValueId)
      .sort((a, b) => (optionOrder.get(valueOption.get(a)!) ?? 0) - (optionOrder.get(valueOption.get(b)!) ?? 0));
    return { ...v, valueIds, label: valueIds.map((vid) => valueLabel.get(vid)).join(" · ") || "Única" };
  });

  return {
    product,
    options,
    variants: variantRows,
    images,
    collectionIds: cols.map((c) => c.collectionId),
    components: comps,
  };
}

export type ProductForEdit = NonNullable<Awaited<ReturnType<typeof getProductForEdit>>>;

function productValues(input: ProductInput) {
  return {
    name: input.name,
    kind: input.kind,
    status: input.status,
    setMode: input.setMode,
    price: input.price,
    compareAtPrice: input.compareAtPrice,
    categoryId: input.categoryId,
    description: input.description,
    details: input.details,
    isFeatured: input.isFeatured,
    isNew: input.isNew,
    seoTitle: input.seoTitle,
    seoDescription: input.seoDescription,
  };
}

async function syncCollections(tx: Tx, productId: number, ids: number[]) {
  await tx.delete(productCollections).where(eq(productCollections.productId, productId));
  const unique = [...new Set(ids)];
  if (unique.length) {
    await tx.insert(productCollections).values(unique.map((collectionId) => ({ productId, collectionId })));
  }
}

/** Un producto sin opciones igual tiene una variante (la "única"), que es donde vive su stock. */
export async function createProduct(input: ProductInput): Promise<number> {
  return getDb().transaction(async (tx) => {
    const slug = await uniqueSlug(tx, products, input.slug || input.name);
    const [res] = await tx.insert(products).values({ ...productValues(input), slug }).$returningId();
    const id = res!.id;
    await syncCollections(tx, id, input.collectionIds);
    if (!(input.kind === "SET" && input.setMode === "COMPOSED")) {
      await tx.insert(variants).values({ productId: id, stock: 0 });
    }
    return id;
  });
}

export async function updateProduct(id: number, input: ProductInput) {
  await getDb().transaction(async (tx) => {
    const [current] = await tx.select({ id: products.id }).from(products).where(eq(products.id, id)).for("update");
    if (!current) throw new CatalogError("El producto no existe.");
    const slug = await uniqueSlug(tx, products, input.slug || input.name, id);
    await tx.update(products).set({ ...productValues(input), slug }).where(eq(products.id, id));
    await syncCollections(tx, id, input.collectionIds);

    const composed = input.kind === "SET" && input.setMode === "COMPOSED";
    if (composed) {
      const [reserved] = await tx
        .select({ n: sql<number>`COALESCE(SUM(${variants.reserved}), 0)` })
        .from(variants)
        .where(eq(variants.productId, id));
      if (Number(reserved?.n) > 0) {
        throw new CatalogError("Hay pedidos pendientes con este producto: no se puede pasar a conjunto armado todavía.");
      }
      await tx.delete(variants).where(eq(variants.productId, id));
      await tx.delete(productOptions).where(eq(productOptions.productId, id));
    } else {
      await tx.delete(setComponents).where(eq(setComponents.setId, id));
      const [any] = await tx.select({ id: variants.id }).from(variants).where(eq(variants.productId, id)).limit(1);
      if (!any) await tx.insert(variants).values({ productId: id, stock: 0 });
    }
  });
}

/** Saca un producto del archivo: vuelve publicado o como borrador. */
export async function unarchiveProduct(id: number, to: "ACTIVE" | "DRAFT") {
  await getDb().update(products).set({ status: to }).where(eq(products.id, id));
}

/** Si el producto ya se vendió, se archiva en vez de borrarse, para no romper el historial. */
export async function deleteOrArchiveProduct(id: number): Promise<"deleted" | "archived"> {
  const db = getDb();
  const [sold] = await db.select({ id: orderItems.id }).from(orderItems).where(eq(orderItems.productId, id)).limit(1);
  if (sold) {
    await db.update(products).set({ status: "ARCHIVED" }).where(eq(products.id, id));
    return "archived";
  }
  const images = await db.select({ path: productImages.path }).from(productImages).where(eq(productImages.productId, id));
  await db.delete(products).where(eq(products.id, id));
  await Promise.all(images.map((i) => deleteStored(i.path)));
  return "deleted";
}

/* ───────────── Opciones y variantes ───────────── */

export async function saveOptions(productId: number, input: OptionsInput) {
  await getDb().transaction(async (tx) => {
    const [product] = await tx
      .select({ kind: products.kind, setMode: products.setMode })
      .from(products)
      .where(eq(products.id, productId))
      .for("update");
    if (!product) throw new CatalogError("El producto no existe.");
    if (product.kind === "SET" && product.setMode === "COMPOSED") {
      throw new CatalogError("Los conjuntos armados toman talles y colores de sus partes.");
    }

    const existingOpts = await tx.select({ id: productOptions.id }).from(productOptions).where(eq(productOptions.productId, productId));
    const existingOptIds = new Set(existingOpts.map((o) => o.id));
    const keptOptIds: number[] = [];
    const resolved: { id: number; values: { id: number }[] }[] = [];

    for (const [i, opt] of input.entries()) {
      let optId: number;
      if (opt.id && existingOptIds.has(opt.id)) {
        optId = opt.id;
        await tx
          .update(productOptions)
          .set({ name: opt.name, isColor: opt.isColor, position: i })
          .where(eq(productOptions.id, optId));
      } else {
        const [r] = await tx
          .insert(productOptions)
          .values({ productId, name: opt.name, isColor: opt.isColor, position: i })
          .$returningId();
        optId = r!.id;
      }
      keptOptIds.push(optId);

      const existingVals = await tx.select({ id: optionValues.id }).from(optionValues).where(eq(optionValues.optionId, optId));
      const existingValIds = new Set(existingVals.map((v) => v.id));
      const keptValIds: number[] = [];
      for (const [j, val] of opt.values.entries()) {
        const swatchHex = opt.isColor ? val.swatchHex : null;
        if (val.id && existingValIds.has(val.id)) {
          await tx.update(optionValues).set({ label: val.label, swatchHex, position: j }).where(eq(optionValues.id, val.id));
          keptValIds.push(val.id);
        } else {
          const [r] = await tx.insert(optionValues).values({ optionId: optId, label: val.label, swatchHex, position: j }).$returningId();
          keptValIds.push(r!.id);
        }
      }
      const removedVals = [...existingValIds].filter((v) => !keptValIds.includes(v));
      if (removedVals.length) await tx.delete(optionValues).where(inArray(optionValues.id, removedVals));
      resolved.push({ id: optId, values: keptValIds.map((id) => ({ id })) });
    }

    const removedOpts = [...existingOptIds].filter((o) => !keptOptIds.includes(o));
    if (removedOpts.length) await tx.delete(productOptions).where(inArray(productOptions.id, removedOpts));

    // Variantes actuales (con bloqueo) y sus valores que siguen existiendo.
    const vars = await tx
      .select({ id: variants.id, reserved: variants.reserved })
      .from(variants)
      .where(eq(variants.productId, productId))
      .for("update");
    const links = vars.length
      ? await tx
          .select()
          .from(variantValues)
          .where(inArray(variantValues.variantId, vars.map((v) => v.id)))
      : [];
    const existing = vars.map((v) => ({
      id: v.id,
      reserved: v.reserved,
      valueIds: links.filter((l) => l.variantId === v.id).map((l) => l.optionValueId),
    }));

    const plan = planVariants(resolved, existing);
    if (plan.remove.length) await tx.delete(variants).where(inArray(variants.id, plan.remove));
    if (plan.deactivate.length) {
      await tx.update(variants).set({ isActive: false }).where(inArray(variants.id, plan.deactivate));
    }
    for (const [i, combo] of plan.create.entries()) {
      const [r] = await tx.insert(variants).values({ productId, stock: 0, position: existing.length + i }).$returningId();
      if (combo.length) {
        await tx.insert(variantValues).values(combo.map((optionValueId) => ({ variantId: r!.id, optionValueId })));
      }
    }
  });
}

export async function saveVariantRows(productId: number, rows: VariantRowInput[]) {
  await getDb().transaction(async (tx) => {
    const current = await tx
      .select({ id: variants.id, reserved: variants.reserved })
      .from(variants)
      .where(eq(variants.productId, productId))
      .for("update");
    const reservedById = new Map(current.map((v) => [v.id, v.reserved]));

    for (const row of rows) {
      const reserved = reservedById.get(row.id);
      if (reserved === undefined) throw new CatalogError("Una de las variantes ya no existe. Recargá la página.");
      const err = validateStock(row.stock, reserved);
      if (err) throw new CatalogError(err);
      if (row.sku) {
        const [dup] = await tx
          .select({ id: variants.id })
          .from(variants)
          .where(and(eq(variants.sku, row.sku), ne(variants.id, row.id)))
          .limit(1);
        if (dup) throw new CatalogError(`El SKU "${row.sku}" ya está usado en otra variante.`);
      }
      await tx
        .update(variants)
        .set({ sku: row.sku, priceOverride: row.priceOverride, stock: row.stock, isActive: row.isActive })
        .where(and(eq(variants.id, row.id), eq(variants.productId, productId)));
    }
  });
}

/* ───────────── Conjuntos armados ───────────── */

export async function listComponentCandidates(excludeId: number) {
  return getDb()
    .select({ id: products.id, name: products.name, kind: products.kind, status: products.status })
    .from(products)
    .where(and(ne(products.id, excludeId), ne(products.kind, "SET")))
    .orderBy(asc(products.name));
}

export async function saveComponents(setId: number, componentIds: number[]) {
  const unique = [...new Set(componentIds)].filter((id) => id !== setId);
  if (unique.length < 2) throw new CatalogError("Un conjunto armado necesita al menos dos partes.");
  if (unique.length > 4) throw new CatalogError("Máximo 4 partes por conjunto.");
  await getDb().transaction(async (tx) => {
    const parts = await tx
      .select({ id: products.id, kind: products.kind })
      .from(products)
      .where(inArray(products.id, unique));
    if (parts.length !== unique.length || parts.some((p) => p.kind === "SET")) {
      throw new CatalogError("Las partes tienen que ser productos sueltos (no otros conjuntos).");
    }
    await tx.delete(setComponents).where(eq(setComponents.setId, setId));
    await tx.insert(setComponents).values(unique.map((componentId, position) => ({ setId, componentId, position })));
  });
}

/* ───────────── Guía de talles ───────────── */

export async function saveSizeGuide(productId: number, guide: { columns: string[]; rows: string[][] } | null) {
  await getDb().update(products).set({ sizeGuide: guide }).where(eq(products.id, productId));
}

/* ───────────── Imágenes ───────────── */

export async function addProductImages(productId: number, files: File[], optionValueId: number | null) {
  const db = getDb();
  const [{ max } = { max: -1 }] = await db
    .select({ max: sql<number>`COALESCE(MAX(${productImages.position}), -1)` })
    .from(productImages)
    .where(eq(productImages.productId, productId));
  const [product] = await db.select({ name: products.name }).from(products).where(eq(products.id, productId));
  if (!product) throw new CatalogError("El producto no existe.");

  let position = Number(max) + 1;
  for (const file of files) {
    const stored = await storeImage(file, "products", String(productId));
    await db.insert(productImages).values({
      productId,
      optionValueId,
      path: stored.path,
      width: stored.width,
      height: stored.height,
      alt: product.name,
      position: position++,
    });
  }
}

export async function updateProductImage(id: number, data: { alt: string; optionValueId: number | null }) {
  await getDb().update(productImages).set(data).where(eq(productImages.id, id));
}

export async function deleteProductImage(id: number) {
  const db = getDb();
  const [img] = await db.select({ path: productImages.path }).from(productImages).where(eq(productImages.id, id));
  if (!img) return;
  await db.delete(productImages).where(eq(productImages.id, id));
  await deleteStored(img.path);
}

export async function moveProductImage(id: number, direction: -1 | 1) {
  await getDb().transaction(async (tx) => {
    const [img] = await tx.select().from(productImages).where(eq(productImages.id, id)).for("update");
    if (!img) return;
    const all = await tx
      .select({ id: productImages.id })
      .from(productImages)
      .where(eq(productImages.productId, img.productId))
      .orderBy(asc(productImages.position), asc(productImages.id))
      .for("update");
    const idx = all.findIndex((i) => i.id === id);
    const target = idx + direction;
    if (target < 0 || target >= all.length) return;
    [all[idx], all[target]] = [all[target]!, all[idx]!];
    for (const [position, row] of all.entries()) {
      await tx.update(productImages).set({ position }).where(eq(productImages.id, row.id));
    }
  });
}

/* ───────────── Categorías y colecciones ───────────── */

export async function listCategoriesAdmin() {
  return getDb()
    .select({
      id: categories.id,
      name: categories.name,
      slug: categories.slug,
      description: categories.description,
      position: categories.position,
      isActive: categories.isActive,
      productCount: sql<number>`(SELECT COUNT(*) FROM products p WHERE p.category_id = ${categories.id})`,
    })
    .from(categories)
    .orderBy(asc(categories.position), asc(categories.name));
}

export async function listCollectionsAdmin() {
  return getDb()
    .select({
      id: collections.id,
      name: collections.name,
      slug: collections.slug,
      description: collections.description,
      imagePath: collections.imagePath,
      position: collections.position,
      isActive: collections.isActive,
      isFeatured: collections.isFeatured,
      productCount: sql<number>`(SELECT COUNT(*) FROM product_collections pc WHERE pc.collection_id = ${collections.id})`,
    })
    .from(collections)
    .orderBy(asc(collections.position), asc(collections.name));
}

type TaxonomyInput = {
  name: string;
  slug: string | null;
  description: string | null;
  position: number;
  isActive: boolean;
  isFeatured: boolean;
};

export async function saveCategory(id: number | null, input: TaxonomyInput) {
  const db = getDb();
  const slug = await uniqueSlug(db, categories, input.slug || input.name, id ?? undefined);
  const values = { name: input.name, slug, description: input.description, position: input.position, isActive: input.isActive };
  if (id) await db.update(categories).set(values).where(eq(categories.id, id));
  else await db.insert(categories).values(values);
}

export async function deleteCategory(id: number) {
  await getDb().delete(categories).where(eq(categories.id, id)); // los productos quedan sin categoría
}

export async function saveCollection(id: number | null, input: TaxonomyInput, image: File | null) {
  const db = getDb();
  const slug = await uniqueSlug(db, collections, input.slug || input.name, id ?? undefined);
  const values: Partial<typeof collections.$inferInsert> = {
    name: input.name,
    slug,
    description: input.description,
    position: input.position,
    isActive: input.isActive,
    isFeatured: input.isFeatured,
  };
  let oldImage: string | null = null;
  if (image && image.size > 0) {
    const stored = await storeImage(image, "collections", "covers");
    values.imagePath = stored.path;
    if (id) {
      const [cur] = await db.select({ imagePath: collections.imagePath }).from(collections).where(eq(collections.id, id));
      oldImage = cur?.imagePath ?? null;
    }
  }
  if (id) await db.update(collections).set(values).where(eq(collections.id, id));
  else await db.insert(collections).values(values as typeof collections.$inferInsert);
  if (oldImage) await deleteStored(oldImage);
}

export async function deleteCollection(id: number) {
  const db = getDb();
  const [cur] = await db.select({ imagePath: collections.imagePath }).from(collections).where(eq(collections.id, id));
  await db.delete(collections).where(eq(collections.id, id));
  if (cur?.imagePath) await deleteStored(cur.imagePath);
}

export async function listTaxonomiesForSelect() {
  const db = getDb();
  const [cats, cols] = await Promise.all([
    db.select({ id: categories.id, name: categories.name }).from(categories).orderBy(asc(categories.position)),
    db.select({ id: collections.id, name: collections.name }).from(collections).orderBy(asc(collections.position)),
  ]);
  return { categories: cats, collections: cols };
}
