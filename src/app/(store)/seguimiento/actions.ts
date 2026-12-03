"use server";

import { after } from "next/server";
import { z } from "zod";
import type { ActionResult } from "@/lib/action-result";
import { sendOrdersLookupEmail } from "@/server/orders/emails";
import { listOrdersByEmail } from "@/server/orders/service";
import { rateLimit } from "@/server/security/rate-limit";
import { clientIp } from "@/server/security/request";

const emailSchema = z.string().trim().toLowerCase().max(160).email();

/**
 * Siempre responde lo mismo, haya pedidos o no, y el mail sale después de responder: así
 * nadie puede averiguar si un mail compró en la tienda. Los pedidos solo se ven desde el mail.
 */
export async function lookupOrdersAction(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  const parsed = emailSchema.safeParse(fd.get("email"));
  if (!parsed.success) return { error: "Revisá el mail." };
  const email = parsed.data;

  const ip = await clientIp();
  const [byIp, byEmail] = await Promise.all([
    rateLimit(`lookup:ip:${ip}`, 8, 3600).catch(() => ({ ok: true })),
    rateLimit(`lookup:mail:${email}`, 3, 3600).catch(() => ({ ok: true })),
  ]);
  if (!byIp.ok) return { error: "Hiciste muchos intentos. Probá más tarde o escribinos." };

  if (byEmail.ok) {
    after(async () => {
      const list = await listOrdersByEmail(email);
      if (list.length) await sendOrdersLookupEmail(email, list);
    });
  }
  return { ok: true, message: email };
}
