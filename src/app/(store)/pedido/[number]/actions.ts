"use server";

import { after } from "next/server";
import { revalidatePath } from "next/cache";
import type { ActionResult } from "@/lib/action-result";
import { notifyOwner } from "@/server/orders/emails";
import { addProofRecord, countProofs, getOrderById, getOrderForCustomer, MAX_PROOFS } from "@/server/orders/service";
import { rateLimit } from "@/server/security/rate-limit";
import { clientIp } from "@/server/security/request";
import { storeProof, UploadError } from "@/server/storage";

export async function uploadProofAction(number: string, token: string, _prev: ActionResult, fd: FormData): Promise<ActionResult> {
  const ip = await clientIp();
  const limit = await rateLimit(`proof:${ip}`, 10, 3600).catch(() => ({ ok: true }));
  if (!limit.ok) return { error: "Hiciste muchos intentos. Mandanos el comprobante por WhatsApp." };

  const full = await getOrderForCustomer(number, token);
  if (!full) return { error: "No encontramos el pedido." };
  const { order } = full;
  if (order.status !== "PENDING_PAYMENT") return { error: "Este pedido ya no está pendiente de pago." };

  const file = fd.get("proof");
  if (!(file instanceof File) || file.size === 0) return { error: "Elegí el archivo del comprobante." };
  if ((await countProofs(order.id)) >= MAX_PROOFS) return { error: "Ya recibimos varios comprobantes. Si falta algo, escribinos por WhatsApp." };

  try {
    const stored = await storeProof(file, order.id);
    await addProofRecord(order.id, { ...stored, originalName: file.name || "comprobante" });
  } catch (err) {
    if (err instanceof UploadError) return { error: err.message };
    console.error("[proof]", err);
    return { error: "No pudimos guardar el comprobante. Probá de nuevo o mandalo por WhatsApp." };
  }

  after(async () => {
    const updated = await getOrderById(order.id);
    if (updated) await notifyOwner(updated, "comprobante");
  });
  revalidatePath(`/pedido/${number}`);
  return { ok: true, message: "¡Recibimos tu comprobante! Te avisamos por mail cuando confirmemos el pago." };
}
