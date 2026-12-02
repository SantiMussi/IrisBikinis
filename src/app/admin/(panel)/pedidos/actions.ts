"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import type { ActionResult } from "@/lib/action-result";
import { requireAdmin } from "@/server/auth/session";
import { revalidateStore } from "@/server/catalog/admin";
import { sendOrderPaidEmail } from "@/server/orders/emails";
import { cancelOrder, getOrderById, markOrderDelivered, markOrderPaid, markOrderShipped, OrderError, saveInternalNotes } from "@/server/orders/service";

const idSchema = z.coerce.number().int().positive();

async function run(id: number, fn: (actor: string) => Promise<unknown>, message: string): Promise<ActionResult> {
  const admin = await requireAdmin();
  const orderId = idSchema.parse(id);
  try {
    await fn(`admin:${admin.email}`);
  } catch (err) {
    if (err instanceof OrderError) return { error: err.message };
    console.error("[orders]", err);
    return { error: "No se pudo guardar. Probá de nuevo." };
  }
  revalidatePath(`/admin/pedidos/${orderId}`);
  revalidatePath("/admin/pedidos");
  revalidateStore(); // el stock cambió
  return { ok: true, message };
}

export async function markPaidAction(id: number): Promise<ActionResult> {
  const res = await run(id, (actor) => markOrderPaid(id, actor), "Marcado como pagado. Le avisamos por mail.");
  if (res.ok) {
    after(async () => {
      const full = await getOrderById(id);
      if (full) await sendOrderPaidEmail(full);
    });
  }
  return res;
}

export async function cancelAction(id: number, _prev: ActionResult, fd: FormData): Promise<ActionResult> {
  const note = String(fd.get("note") ?? "").trim().slice(0, 300);
  return run(id, (actor) => cancelOrder(id, actor, note || undefined), "Pedido cancelado y stock devuelto.");
}

export async function shipAction(id: number, _prev: ActionResult, fd: FormData): Promise<ActionResult> {
  const number = String(fd.get("trackingNumber") ?? "").trim().slice(0, 80);
  const url = String(fd.get("trackingUrl") ?? "").trim().slice(0, 255);
  if (url && !/^https?:\/\//.test(url)) return { error: "El link de seguimiento tiene que empezar con https://" };
  return run(id, (actor) => markOrderShipped(id, actor, { number, url }), "Marcado como enviado.");
}

export async function deliverAction(id: number): Promise<ActionResult> {
  return run(id, (actor) => markOrderDelivered(id, actor), "Marcado como entregado.");
}

export async function notesAction(id: number, _prev: ActionResult, fd: FormData): Promise<ActionResult> {
  const notes = String(fd.get("internalNotes") ?? "").trim().slice(0, 2000);
  return run(id, () => saveInternalNotes(id, notes), "Notas guardadas.");
}
