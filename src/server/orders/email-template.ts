/**
 * Plantilla de los mails, con la estética de la tienda: fondo espuma, el logo arriba, una
 * franja de agua (el mismo turquesa del hero) con el título adentro y reflejos, y la tarjeta
 * con el contenido. Todo en tablas y estilos en línea, que es lo único que respetan todos los
 * clientes de mail. Fraunces y Jost cargan donde se puede (Apple Mail, iOS); en el resto
 * quedan Georgia y Helvetica, que se parecen.
 *
 * No depende del servidor (ni env ni base de datos) para poder armar una vista previa suelta.
 */
import { formatARS } from "@/lib/money";

export const C = {
  espuma: "#F4FAF9",
  arena: "#F1ECE0",
  laguna: "#3F94A6",
  honda: "#2B6F7E",
  marea: "#1C3D63",
  suave: "#4A6380",
  clara: "#9DC3CB",
  concha: "#E8B9A0",
  linea: "#E3ECEA",
};

export const SERIF = "'Fraunces',Georgia,'Times New Roman',serif";
export const SANS = "'Jost','Helvetica Neue',Helvetica,Arial,sans-serif";

export const esc = (s: string | number | null | undefined) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export type ShellOptions = {
  /** URL de la tienda, sin barra final (para el logo y los links del pie). */
  base: string;
  /** Línea chiquita arriba del título, en mayúsculas ("Pedido IB-0012"). */
  kicker: string;
  title: string;
  /** Lo que muestra la bandeja de entrada al lado del asunto. */
  preheader: string;
  body: string;
  instagram?: string;
  /** Cierre con firma (los mails a la clienta); los avisos internos van sin. */
  signoff?: boolean;
  /** Por qué le llega el mail, abajo de todo. */
  note?: string;
};

/** Reflejos en el agua, como los del hero: [ancho, separación] en px. */
const GLINTS: [number, number][] = [
  [26, 0],
  [10, 16],
  [34, 22],
  [14, 18],
  [8, 26],
  [22, 14],
];

function glints() {
  const bars = GLINTS.map(
    ([w, gap], i) =>
      `<span style="display:inline-block;width:${w}px;height:2px;margin-left:${gap}px;border-radius:2px;background:${C.espuma};opacity:${i % 2 ? 0.35 : 0.6};vertical-align:${i % 3 ? "top" : "bottom"}"></span>`,
  ).join("");
  return `<div style="margin-top:24px;height:8px;font-size:0;line-height:0">${bars}</div>`;
}

export function shell(o: ShellOptions) {
  const ig = o.instagram ? `https://www.instagram.com/${encodeURIComponent(o.instagram)}/` : "";
  const footLinks = [
    `<a href="${esc(o.base)}/seguimiento" style="color:${C.honda};text-decoration:underline">Seguí tu pedido</a>`,
    `<a href="${esc(o.base)}/contacto" style="color:${C.honda};text-decoration:underline">Contacto</a>`,
    ig ? `<a href="${esc(ig)}" style="color:${C.honda};text-decoration:underline">@${esc(o.instagram)}</a>` : "",
  ]
    .filter(Boolean)
    .join(`<span style="color:${C.clara}">&nbsp;&nbsp;·&nbsp;&nbsp;</span>`);

  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light only">
<meta name="supported-color-schemes" content="light">
<title>${esc(o.title)}</title>
<link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,600&amp;family=Jost:wght@300;400;500&amp;display=swap" rel="stylesheet">
<style>
body{margin:0;padding:0;-webkit-text-size-adjust:100%}
a{color:${C.honda}}
@media (max-width:600px){
  .ib-pad{padding-left:22px!important;padding-right:22px!important}
  .ib-title{font-size:27px!important}
  .ib-logo{width:160px!important}
}
</style>
</head>
<body style="margin:0;padding:0;background:${C.espuma}">
<div style="display:none;max-height:0;max-width:0;overflow:hidden;opacity:0;mso-hide:all">${esc(o.preheader)}${"&#8199;&#65279;&#847;".repeat(40)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${C.espuma}" style="background:${C.espuma}">
<tr><td align="center" style="padding:30px 12px 44px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:580px">

<tr><td align="center" style="padding:0 0 26px">
<a href="${esc(o.base)}" style="text-decoration:none"><img class="ib-logo" src="${esc(o.base)}/brand/logo.png" width="200" alt="IRIS Bikinis" style="display:block;width:200px;max-width:100%;height:auto;border:0;font-family:${SERIF};font-size:34px;letter-spacing:6px;color:${C.laguna}"></a>
</td></tr>

<tr><td class="ib-pad" bgcolor="${C.laguna}" style="background:${C.laguna};background-image:linear-gradient(180deg,${C.laguna},${C.honda});border-radius:22px 22px 0 0;border-top:3px solid ${C.clara};padding:30px 38px 26px">
<div style="font-family:${SANS};font-size:11px;letter-spacing:3px;text-transform:uppercase;color:#D3E8EB">${esc(o.kicker)}</div>
<h1 class="ib-title" style="margin:10px 0 0;font-family:${SERIF};font-weight:400;font-size:31px;line-height:1.15;color:${C.espuma}">${esc(o.title)}</h1>
${glints()}
</td></tr>

<tr><td class="ib-pad" bgcolor="#FFFFFF" style="background:#FFFFFF;border-radius:0 0 22px 22px;padding:30px 38px 36px;font-family:${SANS};font-size:15px;line-height:1.65;color:${C.marea}">
${o.body}
${
  o.signoff
    ? `<p style="margin:32px 0 0;font-family:${SERIF};font-style:italic;font-size:18px;line-height:1.4;color:${C.honda}">Nos vemos en la playa,<br><span style="font-style:normal;color:${C.marea}">Iris</span></p>`
    : ""
}
</td></tr>

<tr><td align="center" style="padding:28px 16px 0;font-family:${SANS};font-size:13px;line-height:1.8;color:${C.suave}">
${footLinks}
<div style="margin-top:10px;font-family:${SERIF};font-size:15px;letter-spacing:4px;color:${C.laguna}">IRIS</div>
<div style="font-size:12px">Bikinis para tus días de playa</div>
${o.note ? `<div style="margin-top:12px;font-size:11px;color:${C.clara}">${esc(o.note)}</div>` : ""}
</td></tr>

</table>
</td></tr>
</table>
</body>
</html>`;
}

export function p(html: string, style = "") {
  return `<p style="margin:0 0 14px;${style}">${html}</p>`;
}

/** Título chiquito de sección, como las etiquetas de la tienda. */
export function label(text: string, style = "") {
  return `<div style="margin:0 0 10px;font-family:${SANS};font-size:11px;letter-spacing:2.5px;text-transform:uppercase;color:${C.suave};${style}">${esc(text)}</div>`;
}

/** Botón píldora, igual a los de la tienda. */
export function button(href: string, text: string) {
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:26px 0 8px"><tr>
<td bgcolor="${C.honda}" style="background:${C.honda};border-radius:999px">
<a href="${esc(href)}" style="display:inline-block;padding:15px 30px;font-family:${SANS};font-size:12px;font-weight:500;letter-spacing:3px;text-transform:uppercase;color:${C.espuma};text-decoration:none;border-radius:999px">${esc(text)}&nbsp;&nbsp;&rarr;</a>
</td></tr></table>`;
}

/** Recuadro de color para datos (transferencia, seguimiento, retiro). */
export function box(html: string, tone: "arena" | "concha" | "agua" = "arena") {
  const bg = tone === "concha" ? "#F8E7DD" : tone === "agua" ? "#E4F0F1" : C.arena;
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:22px 0"><tr>
<td bgcolor="${bg}" style="background:${bg};border-radius:16px;padding:20px 22px;font-family:${SANS};font-size:15px;line-height:1.6;color:${C.marea}">${html}</td>
</tr></table>`;
}

/** Filas "dato: valor" dentro de un recuadro. */
export function rows(pairs: [string, string][]) {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${pairs
    .map(
      ([k, v]) => `<tr>
<td style="padding:4px 12px 4px 0;font-size:13px;color:${C.suave};white-space:nowrap;vertical-align:top">${esc(k)}</td>
<td style="padding:4px 0;font-size:15px;font-weight:500;color:${C.marea};text-align:right;word-break:break-all">${esc(v)}</td>
</tr>`,
    )
    .join("")}</table>`;
}

export type EmailItem = { name: string; quantity: number; optionsLabel: string | null; lineTotal: number; parentId: number | null };
export type EmailOrder = {
  number: string;
  shippingMethod: string;
  shippingZone: string | null;
  shippingCost: number;
  total: number;
};

export function itemsTable({ order, items }: { order: EmailOrder; items: EmailItem[] }) {
  const line = (left: string, right: string, extra = "") =>
    `<tr><td style="padding:12px 0;border-bottom:1px solid ${C.linea};vertical-align:top;${extra}">${left}</td><td style="padding:12px 0 12px 14px;border-bottom:1px solid ${C.linea};text-align:right;white-space:nowrap;vertical-align:top;${extra}">${right}</td></tr>`;
  const products = items
    .filter((i) => i.parentId == null)
    .map((i) =>
      line(
        `<div style="font-family:${SERIF};font-size:17px;line-height:1.3">${esc(i.name)}${i.quantity > 1 ? ` <span style="font-family:${SANS};font-size:13px;color:${C.suave}">× ${i.quantity}</span>` : ""}</div>${
          i.optionsLabel ? `<div style="margin-top:2px;font-size:13px;color:${C.suave}">${esc(i.optionsLabel)}</div>` : ""
        }`,
        formatARS(i.lineTotal),
      ),
    )
    .join("");
  const shipping = order.shippingMethod === "PICKUP" ? "Retiro" : `Envío${order.shippingZone ? ` · ${esc(order.shippingZone)}` : ""}`;
  return `${label(`Tu pedido · ${order.number}`, "margin-top:30px")}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="font-family:${SANS};font-size:15px;color:${C.marea}">
${products}
${line(`<span style="color:${C.suave}">${shipping}</span>`, order.shippingCost ? formatARS(order.shippingCost) : "Sin cargo")}
<tr>
<td style="padding:16px 0 0;font-family:${SANS};font-size:11px;letter-spacing:2.5px;text-transform:uppercase;color:${C.suave}">Total</td>
<td style="padding:16px 0 0 14px;text-align:right;white-space:nowrap;font-family:${SERIF};font-size:24px;color:${C.marea}">${formatARS(order.total)}</td>
</tr>
</table>`;
}

const STATUS: Record<string, [string, string]> = {
  PENDING_PAYMENT: ["Esperando la transferencia", "#F8E7DD"],
  PAID: ["Pago confirmado", "#E4F0F1"],
  SHIPPED: ["En camino", "#E4F0F1"],
  DELIVERED: ["Entregado", "#E4F0F1"],
  CANCELLED: ["Cancelado", C.arena],
  EXPIRED: ["Vencido", C.arena],
};

export type LookupOrder = { number: string; status: string; total: number; createdAt: Date; url: string };

/** Lista de pedidos para el mail de "Seguí tu pedido": cada uno con su link privado. */
export function ordersList(list: LookupOrder[]) {
  const date = new Intl.DateTimeFormat("es-AR", { day: "numeric", month: "long", year: "numeric", timeZone: "America/Argentina/Buenos_Aires" });
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:18px 0 6px;font-family:${SANS};color:${C.marea}">${list
    .map((o) => {
      const [text, bg] = STATUS[o.status] ?? [o.status, C.arena];
      return `<tr>
<td style="padding:16px 0;border-bottom:1px solid ${C.linea};vertical-align:middle">
<a href="${esc(o.url)}" style="text-decoration:none;color:${C.marea}"><span style="font-family:${SERIF};font-size:19px">${esc(o.number)}</span></a>
<div style="margin-top:2px;font-size:13px;color:${C.suave}">${esc(date.format(o.createdAt))} · ${formatARS(o.total)}</div>
<div style="margin-top:8px"><span style="display:inline-block;padding:3px 11px;border-radius:999px;background:${bg};font-size:12px;color:${C.marea}">${esc(text)}</span></div>
</td>
<td style="padding:16px 0 16px 12px;border-bottom:1px solid ${C.linea};text-align:right;vertical-align:middle;white-space:nowrap">
<a href="${esc(o.url)}" style="font-size:12px;font-weight:500;letter-spacing:2px;text-transform:uppercase;color:${C.honda};text-decoration:none">Ver&nbsp;&rarr;</a>
</td>
</tr>`;
    })
    .join("")}</table>`;
}
