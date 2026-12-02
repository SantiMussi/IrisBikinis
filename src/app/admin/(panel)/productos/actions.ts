"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { fromZodError, type ActionResult } from "@/lib/action-result";
import { optionsSchema, productSchema, sizeGuideSchema, variantRowsSchema } from "@/lib/schemas/catalog";
import { requireAdmin } from "@/server/auth/session";
import {
  CatalogError,
  addProductImages,
  createProduct,
  deleteOrArchiveProduct,
  unarchiveProduct,
  deleteProductImage,
  moveProductImage,
  revalidateStore,
  saveComponents,
  saveOptions,
  saveSizeGuide,
  saveVariantRows,
  updateProduct,
  updateProductImage,
} from "@/server/catalog/admin";
import { UploadError } from "@/server/storage";

const idSchema = z.coerce.number().int().positive();

function readProductForm(formData: FormData) {
  return productSchema.safeParse({
    ...Object.fromEntries(formData),
    collectionIds: formData.getAll("collectionIds"),
  });
}

/** Errores esperables se muestran; los demás se registran y se muestra un mensaje genérico. */
function handleError(err: unknown): ActionResult {
  if (err instanceof CatalogError || err instanceof UploadError) return { error: err.message };
  console.error(err);
  return { error: "No se pudo guardar. Probá de nuevo en un momento." };
}

function parseJson(formData: FormData, key: string): unknown {
  try {
    return JSON.parse(String(formData.get(key) ?? "null"));
  } catch {
    return null;
  }
}

export async function createProductAction(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  await requireAdmin();
  const parsed = readProductForm(formData);
  if (!parsed.success) return fromZodError(parsed.error);
  let id: number;
  try {
    id = await createProduct(parsed.data);
  } catch (err) {
    return handleError(err);
  }
  // Fotos elegidas al crear: si alguna falla, el producto queda creado y se avisa en la ficha.
  const files = formData.getAll("images").filter((f): f is File => f instanceof File && f.size > 0).slice(0, 8);
  let photosFailed = false;
  if (files.length) {
    try {
      await addProductImages(id, files, null);
    } catch (err) {
      console.error(err);
      photosFailed = true;
    }
  }
  revalidateStore();
  redirect(`/admin/productos/${id}?creado=1${photosFailed ? "&fotos=error" : ""}`);
}

export async function updateProductAction(productId: number, _prev: ActionResult, formData: FormData): Promise<ActionResult> {
  await requireAdmin();
  const id = idSchema.parse(productId);
  const parsed = readProductForm(formData);
  if (!parsed.success) return fromZodError(parsed.error);
  try {
    await updateProduct(id, parsed.data);
  } catch (err) {
    return handleError(err);
  }
  revalidateStore();
  return { ok: true, message: "Producto guardado." };
}

export async function saveOptionsAction(productId: number, _prev: ActionResult, formData: FormData): Promise<ActionResult> {
  await requireAdmin();
  const parsed = optionsSchema.safeParse(parseJson(formData, "options"));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Opciones inválidas." };
  try {
    await saveOptions(idSchema.parse(productId), parsed.data);
  } catch (err) {
    return handleError(err);
  }
  revalidateStore();
  return { ok: true, message: "Opciones guardadas. Revisá el stock de las variantes nuevas." };
}

export async function saveVariantsAction(productId: number, _prev: ActionResult, formData: FormData): Promise<ActionResult> {
  await requireAdmin();
  const parsed = variantRowsSchema.safeParse(parseJson(formData, "rows"));
  if (!parsed.success) return { error: "Revisá los valores: el stock y los precios tienen que ser números enteros." };
  try {
    await saveVariantRows(idSchema.parse(productId), parsed.data);
  } catch (err) {
    return handleError(err);
  }
  revalidateStore();
  return { ok: true, message: "Stock y precios guardados." };
}

export async function saveComponentsAction(productId: number, _prev: ActionResult, formData: FormData): Promise<ActionResult> {
  await requireAdmin();
  const ids = z.array(idSchema).safeParse(formData.getAll("componentIds"));
  if (!ids.success) return { error: "Selección inválida." };
  try {
    await saveComponents(idSchema.parse(productId), ids.data);
  } catch (err) {
    return handleError(err);
  }
  revalidateStore();
  return { ok: true, message: "Partes del conjunto guardadas." };
}

export async function saveSizeGuideAction(productId: number, _prev: ActionResult, formData: FormData): Promise<ActionResult> {
  await requireAdmin();
  const parsed = sizeGuideSchema.safeParse(parseJson(formData, "guide"));
  if (!parsed.success) return { error: "La tabla tiene valores inválidos." };
  await saveSizeGuide(idSchema.parse(productId), parsed.data);
  revalidateStore();
  return { ok: true, message: "Guía de talles guardada." };
}

export async function uploadImagesAction(productId: number, _prev: ActionResult, formData: FormData): Promise<ActionResult> {
  await requireAdmin();
  const files = formData.getAll("images").filter((f): f is File => f instanceof File && f.size > 0);
  if (!files.length) return { error: "Elegí al menos una foto." };
  if (files.length > 12) return { error: "Subí hasta 12 fotos por vez." };
  const ov = formData.get("optionValueId");
  const optionValueId = ov ? idSchema.safeParse(ov).data ?? null : null;
  try {
    await addProductImages(idSchema.parse(productId), files, optionValueId);
  } catch (err) {
    return handleError(err);
  }
  revalidateStore();
  return { ok: true, message: files.length === 1 ? "Foto subida." : `${files.length} fotos subidas.` };
}

export async function updateImageAction(imageId: number, formData: FormData) {
  await requireAdmin();
  const alt = z.string().trim().max(200).parse(formData.get("alt") ?? "");
  const ov = formData.get("optionValueId");
  await updateProductImage(idSchema.parse(imageId), { alt, optionValueId: ov ? idSchema.parse(ov) : null });
  revalidateStore();
}

export async function deleteImageAction(imageId: number) {
  await requireAdmin();
  await deleteProductImage(idSchema.parse(imageId));
  revalidateStore();
}

export async function moveImageAction(imageId: number, direction: -1 | 1) {
  await requireAdmin();
  await moveProductImage(idSchema.parse(imageId), direction === -1 ? -1 : 1);
  revalidateStore();
}

export async function deleteProductAction(productId: number) {
  await requireAdmin();
  const result = await deleteOrArchiveProduct(idSchema.parse(productId));
  revalidateStore();
  redirect(result === "archived" ? `/admin/productos/${productId}?archivado=1` : "/admin/productos?borrado=1");
}

export async function unarchiveProductAction(productId: number, to: "ACTIVE" | "DRAFT") {
  await requireAdmin();
  const id = idSchema.parse(productId);
  await unarchiveProduct(id, to === "ACTIVE" ? "ACTIVE" : "DRAFT");
  revalidateStore();
  redirect(`/admin/productos/${id}?desarchivado=${to === "ACTIVE" ? "publicado" : "borrador"}`);
}
