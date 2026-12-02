import "server-only";
import { formatARS } from "@/lib/money";
import { env } from "@/server/env";
import { sendMail } from "@/server/mail";
import { notifyOwnerWhatsapp } from "@/server/notify/whatsapp";
import { storeSettings } from "@/server/store-settings";
import type { OrderFull } from "./service";

const esc = (s: string | null | undefined) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const dateAR = (d: Date) =>
  new Intl.DateTimeFormat("es-AR", { dateStyle: "full", timeStyle: "short", timeZone: "America/Argentina/Buenos_Aires" }).format(d);

export function orderUrl(order: { number: string; accessToken: string }) {
  return `${env().APP_URL.replace(/\/$/, "")}/pedido/${order.number}?t=${order.accessToken}`;
}

export function waNumber(contactWa: string, proofWa: string) {
  return (proofWa || contactWa).replace(/\D/g, "");
}

function layout(title: string, body: string) {
  return `<!doctype html><html lang="es"><body style="margin:0;background:#FAF9F3;color:#1C3D63;font-family:Helvetica,Arial,sans-serif">
<div style="max-width:560px;margin:0 auto;padding:32px 20px">
<p style="font-family:Georgia,serif;font-size:28px;letter-spacing:.08em;color:#3F94A6;margin:0 0 24px">IRIS</p>
<h1 style="font-family:Georgia,serif;font-weight:normal;font-size:26px;margin:0 0 16px">${esc(title)}</h1>
${body}
<p style="font-size:12px;color:#4A6380;margin-top:40px">Iris Bikinis · Bikinis para tus días de playa</p>
</div></body></html>`;
}

function itemsTable({ order, items }: OrderFull) {
  const rows = items
    .filter((i) => i.parentId == null)
    .map(
      (i) => `<tr><td style="padding:8px 0;border-bottom:1px solid #DCE6E4">${esc(i.name)} × ${i.quantity}<br><span style="font-size:13px;color:#4A6380">${esc(i.optionsLabel)}</span></td>
<td style="padding:8px 0;border-bottom:1px solid #DCE6E4;text-align:right;white-space:nowrap">${formatARS(i.lineTotal)}</td></tr>`,
    )
    .join("");
  return `<table style="width:100%;border-collapse:collapse;font-size:15px">${rows}
<tr><td style="padding:8px 0">Envío${order.shippingZone ? ` (${esc(order.shippingZone)})` : order.shippingMethod === "PICKUP" ? " (retiro)" : ""}</td><td style="text-align:right">${order.shippingCost ? formatARS(order.shippingCost) : "Sin cargo"}</td></tr>
<tr><td style="padding:8px 0;font-weight:bold">Total</td><td style="text-align:right;font-weight:bold">${formatARS(order.total)}</td></tr></table>`;
}

function button(href: string, label: string) {
  return `<p style="margin:28px 0"><a href="${esc(href)}" style="background:#2B6F7E;color:#FAF9F3;padding:14px 26px;border-radius:999px;text-decoration:none;font-size:14px;letter-spacing:.08em">${esc(label)}</a></p>`;
}

/** A la clienta: pedido recibido, con los datos para transferir. */
export async function sendOrderCreatedEmail(full: OrderFull) {
  const { order } = full;
  const [bank, contact] = await Promise.all([storeSettings("bank"), storeSettings("contact")]);
  const url = orderUrl(order);
  const wa = waNumber(contact.whatsapp, bank.proofWhatsapp);
  const bankRows = [
    ["Titular", bank.holder],
    ["Banco", bank.bank],
    ["CBU/CVU", bank.cbu],
    ["Alias", bank.alias],
    ["CUIT", bank.cuit],
    ["Monto", formatARS(order.total)],
    ["Concepto", order.number],
  ].filter(([, v]) => v);
  const html = layout(
    `¡Gracias, ${order.customerName.split(" ")[0]}! Recibimos tu pedido ${order.number}`,
    `<p style="font-size:15px;line-height:1.6">Te reservamos los productos hasta el <strong>${esc(order.expiresAt ? dateAR(order.expiresAt) : "")}</strong>. Para confirmarlo, transferí el total y mandanos el comprobante.</p>
<div style="background:#F1ECE0;border-radius:12px;padding:18px 20px;margin:20px 0;font-size:15px;line-height:1.9">
${bankRows.map(([k, v]) => `<div><span style="color:#4A6380">${k}:</span> <strong>${esc(v)}</strong></div>`).join("")}
${bank.extraInstructions ? `<p style="margin:10px 0 0;font-size:14px">${esc(bank.extraInstructions)}</p>` : ""}
</div>
${button(url, "Subir el comprobante")}
${wa ? `<p style="font-size:14px">También podés mandarlo por WhatsApp al <a href="https://wa.me/${wa}" style="color:#2B6F7E">+${wa}</a> con tu número de pedido.</p>` : ""}
${itemsTable(full)}`,
  );
  const text = [
    `Recibimos tu pedido ${order.number}. Total: ${formatARS(order.total)}.`,
    `Transferí a: ${bankRows.map(([k, v]) => `${k}: ${v}`).join(" | ")}`,
    `Subí el comprobante acá: ${url}`,
  ].join("\n");
  return sendMail({ to: order.email, subject: `Tu pedido ${order.number} · datos para transferir`, html, text, replyTo: contact.email || undefined });
}

/** A la clienta: pago confirmado. */
export async function sendOrderPaidEmail(full: OrderFull) {
  const { order } = full;
  const [shipping, contact] = await Promise.all([storeSettings("shipping"), storeSettings("contact")]);
  const next =
    order.shippingMethod === "PICKUP"
      ? `Te esperamos para retirarlo en ${esc(shipping.pickupAddress)}.${shipping.pickupInstructions ? ` ${esc(shipping.pickupInstructions)}` : ""}`
      : "Lo preparamos y te avisamos cuando salga, con el número de seguimiento.";
  const html = layout(
    `¡Pago confirmado! Pedido ${order.number}`,
    `<p style="font-size:15px;line-height:1.6">Ya recibimos tu transferencia. ${next}</p>${button(orderUrl(order), "Ver mi pedido")}${itemsTable(full)}`,
  );
  return sendMail({
    to: order.email,
    subject: `Pago confirmado · pedido ${order.number}`,
    html,
    text: `Confirmamos el pago de tu pedido ${order.number}. ${next.replace(/<[^>]+>/g, "")}\n${orderUrl(order)}`,
    replyTo: contact.email || undefined,
  });
}

/** A la dueña: aviso de pedido nuevo o de comprobante subido, por WhatsApp y por mail a la vez. */
export async function notifyOwner(full: OrderFull, what: "nuevo" | "comprobante") {
  await Promise.allSettled([notifyOwnerWhatsapp(full, what), notifyOwnerByMail(full, what)]);
}

async function notifyOwnerByMail(full: OrderFull, what: "nuevo" | "comprobante") {
  const contact = await storeSettings("contact");
  if (!contact.email) return false;
  const { order } = full;
  const admin = `${env().APP_URL.replace(/\/$/, "")}/admin/pedidos/${order.id}`;
  const title = what === "nuevo" ? `Pedido nuevo ${order.number} · ${formatARS(order.total)}` : `Comprobante recibido · ${order.number}`;
  const html = layout(
    title,
    `<p style="font-size:15px">${esc(order.customerName)} · ${esc(order.email)} · ${esc(order.phone)}</p>${button(admin, "Ver en el panel")}${itemsTable(full)}`,
  );
  return sendMail({ to: contact.email, subject: title, html, text: `${title}\n${admin}`, replyTo: order.email });
}
