"use server";

import { after } from "next/server";
import { fromZodError, type ActionResult } from "@/lib/action-result";
import { checkoutSchema } from "@/lib/schemas/checkout";
import { notifyOwner, sendOrderCreatedEmail } from "@/server/orders/emails";
import { createOrder, getOrderById, OrderError, PricingError, StockError } from "@/server/orders/service";
import { DEFAULT_PROVIDER } from "@/server/payments";
import { rateLimit } from "@/server/security/rate-limit";
import { clientIp } from "@/server/security/request";

export type CheckoutResult = ActionResult & {
  /** Adónde ir cuando el pedido se creó. */
  url?: string;
  /** Índices de líneas del carrito que ya no se pueden comprar. */
  badLines?: number[];
};

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "");

export async function placeOrderAction(_prev: CheckoutResult, fd: FormData): Promise<CheckoutResult> {
  const ip = await clientIp();
  const limit = await rateLimit(`checkout:${ip}`, 8, 600).catch(() => ({ ok: true }));
  if (!limit.ok) return { error: "Hiciste muchos intentos seguidos. Esperá unos minutos y probá de nuevo." };

  let lines: unknown = [];
  try {
    lines = JSON.parse(str(fd, "lines"));
  } catch {
    return { error: "No pudimos leer tu carrito. Recargá la página." };
  }

  const parsed = checkoutSchema.safeParse({
    customerName: str(fd, "customerName"),
    email: str(fd, "email"),
    phone: str(fd, "phone"),
    dni: str(fd, "dni"),
    shippingMethod: str(fd, "shippingMethod"),
    shippingZone: str(fd, "shippingZone"),
    street: str(fd, "street"),
    streetNumber: str(fd, "streetNumber"),
    apartment: str(fd, "apartment"),
    city: str(fd, "city"),
    province: str(fd, "province"),
    zip: str(fd, "zip"),
    notes: str(fd, "notes"),
    lines,
  });
  if (!parsed.success) return fromZodError(parsed.error);

  try {
    const created = await createOrder(parsed.data, DEFAULT_PROVIDER);
    // Los mails salen después de responder: la clienta no espera al SMTP.
    after(async () => {
      const full = await getOrderById(created.id);
      if (!full) return;
      await Promise.allSettled([sendOrderCreatedEmail(full), notifyOwner(full, "nuevo")]);
    });
    return { ok: true, url: `/pedido/${created.number}?t=${created.accessToken}&nuevo=1` };
  } catch (err) {
    if (err instanceof StockError) {
      const detail = err.items.map((i) => (i.available > 0 ? `${i.name}: quedan ${i.available}` : `${i.name}: sin stock`)).join(". ");
      return { error: `Alguien se llevó lo último. ${detail}. Ajustá tu carrito y probá de nuevo.` };
    }
    if (err instanceof PricingError) {
      return { error: "Algunos productos del carrito ya no están disponibles. Los marcamos abajo.", badLines: err.problems.map((p) => p.index) };
    }
    if (err instanceof OrderError) return { error: err.message };
    console.error("[checkout]", err);
    return { error: "No pudimos crear tu pedido. Probá de nuevo en un momento." };
  }
}
