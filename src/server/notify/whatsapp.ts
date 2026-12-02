import "server-only";
import { formatARS } from "@/lib/money";
import { env } from "@/server/env";
import type { OrderFull } from "@/server/orders/service";

/**
 * Avisos a la dueña por WhatsApp vía CallMeBot (https://www.callmebot.com).
 * Se activa con CALLMEBOT_PHONE y CALLMEBOT_APIKEY; sin eso no hace nada.
 * Nunca tira error: si CallMeBot falla, el pedido sigue igual y queda en el log.
 */
async function sendWhatsapp(text: string): Promise<boolean> {
  const { CALLMEBOT_PHONE, CALLMEBOT_APIKEY } = env();
  const phone = (CALLMEBOT_PHONE ?? "").replace(/\D/g, "");
  if (!phone || !CALLMEBOT_APIKEY) {
    console.info("[whatsapp] CallMeBot sin configurar, no se envió el aviso.");
    return false;
  }
  const url = `https://api.callmebot.com/whatsapp.php?phone=%2B${phone}&apikey=${encodeURIComponent(CALLMEBOT_APIKEY)}&text=${encodeURIComponent(text)}`;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(15_000), cache: "no-store" });
    if (!res.ok) {
      console.error(`[whatsapp] CallMeBot respondió ${res.status}`);
      return false;
    }
    return true;
  } catch (err) {
    console.error("[whatsapp] no se pudo enviar el aviso", err);
    return false;
  }
}

const AR_TZ = "America/Argentina/Buenos_Aires";
/** "vie 4/12 a las 20:51", en hora argentina. */
function when(d: Date) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("es-AR", { weekday: "short", day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: AR_TZ })
      .formatToParts(d)
      .map((x) => [x.type, x.value]),
  );
  return `${String(p.weekday).replace(".", "")} ${p.day}/${p.month} a las ${p.hour}:${p.minute}`;
}

/** Saca los caracteres que WhatsApp usa para formato, para que un nombre no rompa el mensaje. */
const clean = (s: string | null | undefined) => String(s ?? "").replace(/[*_~`]/g, "").trim();

/** Link para chatear con la clienta, si el teléfono se puede entender como celular argentino. */
function customerWaLink(phone: string) {
  let d = phone.replace(/\D/g, "").replace(/^00/, "");
  if (d.startsWith("54")) d = d.slice(2);
  d = d.replace(/^9/, "").replace(/^0/, "");
  // 11 15 1234 5678 → 11 1234 5678 (el 15 sobra cuando va con código de área)
  if (d.length === 12) d = d.replace(/^(\d{2,4})15/, "$1");
  return d.length === 10 ? `https://wa.me/549${d}` : null;
}

const adminUrl = (id: number) => `${env().APP_URL.replace(/\/$/, "")}/admin/pedidos/${id}`;

const MAX_ITEM_LINES = 15;

function itemsBlock({ items }: OrderFull) {
  const top = items.filter((i) => i.parentId == null);
  const lines: string[] = [];
  for (const i of top.slice(0, MAX_ITEM_LINES)) {
    lines.push(`• ${clean(i.name)} ×${i.quantity} — ${formatARS(i.lineTotal)}`);
    if (i.optionsLabel) lines.push(`   _${clean(i.optionsLabel)}_`);
    for (const c of items.filter((x) => x.parentId === i.id)) {
      lines.push(`   ↳ ${clean(c.name)}${c.optionsLabel ? ` (${clean(c.optionsLabel)})` : ""}`);
    }
  }
  if (top.length > MAX_ITEM_LINES) lines.push(`   …y ${top.length - MAX_ITEM_LINES} más (ver en el panel)`);
  return lines.join("\n");
}

function shippingBlock({ order }: OrderFull) {
  if (order.shippingMethod === "PICKUP") return "🏖️ *Retira en el showroom* — sin cargo";
  const head = `🚚 *Envío a domicilio*${order.shippingZone ? ` · ${clean(order.shippingZone)}` : ""} — ${order.shippingCost ? formatARS(order.shippingCost) : "sin cargo"}`;
  const street = [clean(order.street), clean(order.streetNumber)].filter(Boolean).join(" ");
  const addr = [street, order.apartment ? clean(order.apartment) : ""].filter(Boolean).join(", ");
  const place = [clean(order.city), clean(order.province)].filter(Boolean).join(", ");
  return [head, addr && `   ${addr}`, place && `   ${place}${order.zip ? ` (CP ${clean(order.zip)})` : ""}`].filter(Boolean).join("\n");
}

export function newOrderMessage(full: OrderFull) {
  const { order } = full;
  const wa = customerWaLink(order.phone);
  return [
    `🌊 *¡Pedido nuevo!* · ${order.number}`,
    `💰 *${formatARS(order.total)}* · esperando transferencia`,
    order.expiresAt ? `⏳ Reservado hasta el ${when(order.expiresAt)}` : "",
    "",
    `👤 *${clean(order.customerName)}*`,
    `📱 ${clean(order.phone)}${wa ? `\n   Chatear: ${wa}` : ""}`,
    `✉️ ${clean(order.email)}`,
    order.dni ? `🪪 DNI ${clean(order.dni)}` : "",
    "",
    "🛍️ *Productos*",
    itemsBlock(full),
    "",
    shippingBlock(full),
    order.customerNotes ? `\n📝 _"${clean(order.customerNotes).slice(0, 300)}"_` : "",
    "",
    `Subtotal: ${formatARS(order.subtotal)}`,
    `Envío: ${order.shippingCost ? formatARS(order.shippingCost) : "sin cargo"}`,
    `*Total: ${formatARS(order.total)}*`,
    "",
    `👉 Ver en el panel:\n${adminUrl(order.id)}`,
  ]
    .filter((l, i, all) => l !== "" || (all[i - 1] !== "" && i > 0))
    .join("\n");
}

export function proofMessage(full: OrderFull) {
  const { order, proofs } = full;
  const count = proofs.length;
  return [
    `🧾 *Comprobante recibido* · ${order.number}`,
    "",
    `*${clean(order.customerName)}* subió ${count > 1 ? `otro comprobante (ya van ${count})` : "el comprobante"} de *${formatARS(order.total)}*.`,
    order.expiresAt && order.status === "PENDING_PAYMENT" ? `⏳ La reserva vence el ${when(order.expiresAt)}` : "",
    "",
    "✅ Revisá que la plata esté en la cuenta y marcalo como pagado:",
    adminUrl(order.id),
  ]
    .filter((l, i, all) => l !== "" || all[i - 1] !== "")
    .join("\n");
}

export function notifyOwnerWhatsapp(full: OrderFull, what: "nuevo" | "comprobante") {
  return sendWhatsapp(what === "nuevo" ? newOrderMessage(full) : proofMessage(full));
}
