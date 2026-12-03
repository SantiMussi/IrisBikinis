import "server-only";
import { formatARS } from "@/lib/money";
import { env } from "@/server/env";
import { sendMail } from "@/server/mail";
import { notifyOwnerWhatsapp } from "@/server/notify/whatsapp";
import { storeSettings } from "@/server/store-settings";
import { box, button, C, esc, itemsTable, label, ordersList, p, rows, SERIF, shell, type LookupOrder } from "./email-template";
import type { OrderFull } from "./service";

const dateAR = (d: Date) =>
  new Intl.DateTimeFormat("es-AR", { dateStyle: "full", timeStyle: "short", timeZone: "America/Argentina/Buenos_Aires" }).format(d);

const base = () => env().APP_URL.replace(/\/$/, "");

export function orderUrl(order: { number: string; accessToken: string }) {
  return `${base()}/pedido/${order.number}?t=${order.accessToken}`;
}

export function waNumber(contactWa: string, proofWa: string) {
  return (proofWa || contactWa).replace(/\D/g, "");
}

const firstName = (name: string) => name.trim().split(/\s+/)[0] ?? "";
const NOTE = "Te llega este mail porque hiciste un pedido en Iris Bikinis.";

/** A la clienta: pedido recibido, con los datos para transferir. */
export async function sendOrderCreatedEmail(full: OrderFull) {
  const { order } = full;
  const [bank, contact] = await Promise.all([storeSettings("bank"), storeSettings("contact")]);
  const url = orderUrl(order);
  const wa = waNumber(contact.whatsapp, bank.proofWhatsapp);
  const bankRows = (
    [
      ["Alias", bank.alias],
      ["CBU / CVU", bank.cbu],
      ["Titular", bank.holder],
      ["Banco", bank.bank],
      ["CUIT", bank.cuit],
      ["Concepto", order.number],
    ] as [string, string][]
  ).filter(([, v]) => v);
  const html = shell({
    base: base(),
    instagram: contact.instagram,
    kicker: `Pedido ${order.number}`,
    title: `¡Gracias, ${firstName(order.customerName)}! Recibimos tu pedido`,
    preheader: `Transferí ${formatARS(order.total)} y mandanos el comprobante para confirmarlo.`,
    signoff: true,
    note: NOTE,
    body: `${p(
      `Te reservamos todo hasta el <strong>${esc(order.expiresAt ? dateAR(order.expiresAt) : "")}</strong>. Para confirmarlo, transferí el total y mandanos el comprobante.`,
    )}
${box(
  `${label("Datos para transferir")}
<div style="margin:0 0 12px;font-family:${SERIF};font-size:30px;line-height:1.1;color:${C.marea}">${formatARS(order.total)}</div>
${rows(bankRows)}
${bank.extraInstructions ? `<p style="margin:12px 0 0;font-size:14px;color:${C.suave}">${esc(bank.extraInstructions)}</p>` : ""}`,
)}
${button(url, "Subir el comprobante")}
${wa ? p(`O mandalo por WhatsApp al <a href="https://wa.me/${wa}" style="color:${C.honda}">+${wa}</a> con tu número de pedido.`, `font-size:14px;color:${C.suave}`) : ""}
${itemsTable(full)}`,
  });
  const text = [
    `¡Gracias! Recibimos tu pedido ${order.number}. Total: ${formatARS(order.total)}.`,
    `Transferí a: ${bankRows.map(([k, v]) => `${k}: ${v}`).join(" | ")}`,
    `Subí el comprobante acá: ${url}`,
  ].join("\n");
  return sendMail({ to: order.email, subject: `Tu pedido ${order.number} · datos para transferir`, html, text, replyTo: contact.email || undefined });
}

/** A la clienta: pago confirmado. */
export async function sendOrderPaidEmail(full: OrderFull) {
  const { order } = full;
  const [shipping, contact] = await Promise.all([storeSettings("shipping"), storeSettings("contact")]);
  const pickup = order.shippingMethod === "PICKUP";
  const next = pickup
    ? box(
        `${label("Retiro")}<div style="font-family:${SERIF};font-size:18px">${esc(shipping.pickupAddress)}</div>${
          shipping.pickupInstructions ? `<p style="margin:8px 0 0;font-size:14px;color:${C.suave}">${esc(shipping.pickupInstructions)}</p>` : ""
        }`,
        "agua",
      )
    : p("Ya lo estamos preparando. Cuando salga te mandamos otro mail con el número de seguimiento.");
  const html = shell({
    base: base(),
    instagram: contact.instagram,
    kicker: `Pedido ${order.number}`,
    title: "¡Pago confirmado!",
    preheader: pickup ? "Ya podés pasar a retirarlo." : "Ya estamos preparando tu pedido.",
    signoff: true,
    note: NOTE,
    body: `${p(`Recibimos tu transferencia, ${esc(firstName(order.customerName))}. ¡Gracias!${pickup ? " Te esperamos para retirarlo:" : ""}`)}
${next}
${button(orderUrl(order), "Ver mi pedido")}
${itemsTable(full)}`,
  });
  const text = pickup
    ? `Confirmamos el pago de tu pedido ${order.number}. Te esperamos para retirarlo en ${shipping.pickupAddress}. ${shipping.pickupInstructions}`
    : `Confirmamos el pago de tu pedido ${order.number}. Lo preparamos y te avisamos cuando salga.`;
  return sendMail({
    to: order.email,
    subject: `Pago confirmado · pedido ${order.number}`,
    html,
    text: `${text.trim()}\n${orderUrl(order)}`,
    replyTo: contact.email || undefined,
  });
}

/** A la clienta: el pedido salió, con el seguimiento. */
export async function sendOrderShippedEmail(full: OrderFull) {
  const { order } = full;
  const contact = await storeSettings("contact");
  const url = orderUrl(order);
  const tracking = order.trackingNumber
    ? box(
        `${label("Número de seguimiento")}
<div style="font-family:${SERIF};font-size:24px;letter-spacing:1px;color:${C.marea};word-break:break-all">${esc(order.trackingNumber)}</div>`,
        "agua",
      )
    : "";
  const html = shell({
    base: base(),
    instagram: contact.instagram,
    kicker: `Pedido ${order.number}`,
    title: "¡Tu pedido está en camino!",
    preheader: order.trackingNumber ? `Seguimiento: ${order.trackingNumber}` : "Ya salió tu pedido.",
    signoff: true,
    note: NOTE,
    body: `${p(`${esc(firstName(order.customerName))}, tu pedido ya salió${order.city ? ` para ${esc(order.city)}` : ""}. Pronto lo tenés con vos.`)}
${tracking}
${order.trackingUrl ? `${button(order.trackingUrl, "Seguir el envío")}${p(`<a href="${esc(url)}" style="color:${C.honda}">Ver mi pedido</a>`, "font-size:14px")}` : button(url, "Ver mi pedido")}
${itemsTable(full)}`,
  });
  const text = [
    `Tu pedido ${order.number} está en camino.`,
    order.trackingNumber ? `Seguimiento: ${order.trackingNumber}` : "",
    order.trackingUrl ?? "",
    `Tu pedido: ${url}`,
  ]
    .filter(Boolean)
    .join("\n");
  return sendMail({ to: order.email, subject: `Tu pedido ${order.number} está en camino`, html, text, replyTo: contact.email || undefined });
}

/** A la clienta que pidió ver sus pedidos: la lista, cada uno con su link privado. */
export async function sendOrdersLookupEmail(email: string, list: (Omit<LookupOrder, "url"> & { accessToken: string })[]) {
  const contact = await storeSettings("contact");
  const withUrl = list.map((o) => ({ ...o, url: orderUrl(o) }));
  const many = withUrl.length > 1;
  const html = shell({
    base: base(),
    instagram: contact.instagram,
    kicker: "Seguí tu pedido",
    title: many ? "Tus pedidos" : "Tu pedido",
    preheader: many ? `Tenés ${withUrl.length} pedidos con este mail.` : `Pedido ${withUrl[0]?.number ?? ""}`,
    signoff: true,
    note: "Si no pediste este mail, podés ignorarlo: solo quien tiene este mail puede ver los pedidos.",
    body: `${p(many ? "Estos son los pedidos que hiciste con este mail. Tocá cualquiera para ver cómo va:" : "Este es el pedido que hiciste con este mail. Tocalo para ver cómo va:")}
${ordersList(withUrl)}`,
  });
  const text = ["Tus pedidos en Iris Bikinis:", ...withUrl.map((o) => `${o.number}: ${o.url}`)].join("\n");
  return sendMail({ to: email, subject: many ? "Tus pedidos en Iris Bikinis" : `Tu pedido ${withUrl[0]?.number ?? ""}`, html, text, replyTo: contact.email || undefined });
}

/** A la dueña: aviso de pedido nuevo o de comprobante subido, por WhatsApp y por mail a la vez. */
export async function notifyOwner(full: OrderFull, what: "nuevo" | "comprobante") {
  await Promise.allSettled([notifyOwnerWhatsapp(full, what), notifyOwnerByMail(full, what)]);
}

async function notifyOwnerByMail(full: OrderFull, what: "nuevo" | "comprobante") {
  const contact = await storeSettings("contact");
  if (!contact.email) return false;
  const { order } = full;
  const admin = `${base()}/admin/pedidos/${order.id}`;
  const title = what === "nuevo" ? `Pedido nuevo · ${formatARS(order.total)}` : "Llegó un comprobante";
  const html = shell({
    base: base(),
    kicker: `Pedido ${order.number}`,
    title,
    preheader: `${order.customerName} · ${formatARS(order.total)}`,
    body: `${box(rows([
      ["Clienta", order.customerName],
      ["Mail", order.email],
      ["Teléfono", order.phone],
      ["Entrega", order.shippingMethod === "PICKUP" ? "Retiro" : [order.city, order.province].filter(Boolean).join(", ") || "Envío"],
    ]))}
${button(admin, "Ver en el panel")}
${itemsTable(full)}`,
  });
  const subject = what === "nuevo" ? `Pedido nuevo ${order.number} · ${formatARS(order.total)}` : `Comprobante recibido · ${order.number}`;
  return sendMail({ to: contact.email, subject, html, text: `${subject}\n${admin}`, replyTo: order.email });
}
