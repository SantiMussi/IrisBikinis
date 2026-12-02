"use server";

import { z } from "zod";
import { fromZodError, type ActionResult } from "@/lib/action-result";
import { taxonomySchema } from "@/lib/schemas/catalog";
import { requireAdmin } from "@/server/auth/session";
import {
  deleteCategory,
  deleteCollection,
  revalidateStore,
  saveCategory,
  saveCollection,
} from "@/server/catalog/admin";
import { UploadError } from "@/server/storage";

const idOrNull = z.number().int().positive().nullable();

export async function saveCategoryAction(id: number | null, _prev: ActionResult, formData: FormData): Promise<ActionResult> {
  await requireAdmin();
  const parsed = taxonomySchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fromZodError(parsed.error);
  try {
    await saveCategory(idOrNull.parse(id), parsed.data);
  } catch (err) {
    console.error(err);
    return { error: "No se pudo guardar la categoría." };
  }
  revalidateStore();
  return { ok: true, message: id ? "Categoría guardada." : "Categoría creada." };
}

export async function deleteCategoryAction(id: number) {
  await requireAdmin();
  await deleteCategory(z.number().int().positive().parse(id));
  revalidateStore();
}

export async function saveCollectionAction(id: number | null, _prev: ActionResult, formData: FormData): Promise<ActionResult> {
  await requireAdmin();
  const parsed = taxonomySchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fromZodError(parsed.error);
  const image = formData.get("image");
  try {
    await saveCollection(idOrNull.parse(id), parsed.data, image instanceof File ? image : null);
  } catch (err) {
    if (err instanceof UploadError) return { error: err.message };
    console.error(err);
    return { error: "No se pudo guardar la colección." };
  }
  revalidateStore();
  return { ok: true, message: id ? "Colección guardada." : "Colección creada." };
}

export async function deleteCollectionAction(id: number) {
  await requireAdmin();
  await deleteCollection(z.number().int().positive().parse(id));
  revalidateStore();
}
