import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { StarfishArt, Wave } from "@/components/store/art";
import { CopyButton, ProofUpload } from "@/components/store/order/order-client";
import { formatARS } from "@/lib/money";
import type { OrderStatus } from "@/server/db/enums";
import { waNumber } from "@/server/orders/emails";
import { getOrderForCustomer } from "@/server/orders/service";
import { getProvider } from "@/server/payments";
import { storeSettings } from "@/server/store-settings";
import { uploadProofAction } from "./actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Tu pedido", robots: { index: false, follow: false } };

type Props = { params: Promise<{ number: string }>; searchParams: Promise<{ t?: string; nuevo?: string }> };

const STATUS: Record<OrderStatus, { title: string; text: string; tone: string }> = {
  PENDING_PAYMENT: { title: "Esperando tu transferencia", text: "Tenés el stock reservado hasta la fecha de abajo.", tone: "bg-concha/40" },
  PAID: { title: "¡Pago confirmado!", text: "Ya estamos preparando tu pedido.", tone: "bg-laguna-clara/70" },
  SHIPPED: { title: "Tu pedido está en camino", text: "Te dejamos el seguimiento abajo.", tone: "bg-laguna-clara/70" },
  DELIVERED: { title: "Entregado", text: "¡Que lo disfrutes en la playa!", tone: "bg-laguna-clara/70" },
  CANCELLED: { title: "Pedido cancelado", text: "Si fue un error, escribinos.", tone: "bg-arena" },
  EXPIRED: { title: "El pedido venció", text: "Pasó el plazo para pagar y liberamos el stock. Si ya transferiste, escribinos.", tone: "bg-arena" },
};

const dateAR = (d: Date) =>
  new Intl.DateTimeFormat("es-AR", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZone: "America/Argentina/Buenos_Aires" }).format(d);

export default async function OrderPage({ params, searchParams }: Props) {
  const [{ number }, sp] = await Promise.all([params, searchParams]);
  const full = await getOrderForCustomer(number, sp.t ?? "").catch(() => null);
  if (!full) notFound();
  const { order, items, proofs } = full;

  const [contact, shipping, step] = await Promise.all([
    storeSettings("contact"),
    storeSettings("shipping"),
    getProvider(order.paymentProvider).nextStep({ id: order.id, number: order.number, total: order.total, email: order.email }),
  ]);
  const bank = step.kind === "instructions" ? step.bank : null;
  const wa = waNumber(contact.whatsapp, bank?.proofWhatsapp ?? "");
  const pending = order.status === "PENDING_PAYMENT";
  const status = STATUS[order.status];
  const waText = encodeURIComponent(`Hola! Te mando el comprobante del pedido ${order.number} (${formatARS(order.total)}).`);

  const bankRows: [string, string, boolean][] = bank
    ? (
        [
          ["Alias", bank.alias, true],
          ["CBU / CVU", bank.cbu, true],
          ["Titular", bank.holder, false],
          ["Banco", bank.bank, false],
          ["CUIT", bank.cuit, true],
        ] as [string, string, boolean][]
      ).filter(([, v]) => v)
    : [];

  const parents = items.filter((i) => i.parentId == null);

  return (
    <div className="mx-auto flex max-w-[1100px] flex-col gap-10 px-4 pt-10 pb-24 sm:px-[clamp(16px,4vw,48px)]">
      <header className="flex flex-col items-start gap-4">
        {sp.nuevo && <StarfishArt className="ib-star size-14 text-laguna" />}
        <span className="label text-laguna-honda">Pedido {order.number}</span>
        <h1 className="ib-rise font-display text-[clamp(36px,5vw,60px)] leading-[1.02]">
          {sp.nuevo && pending ? (
            <>
              ¡Gracias, {order.customerName.split(" ")[0]}! <span className="font-accent text-laguna italic">Ya casi</span>
            </>
          ) : (
            status.title
          )}
        </h1>
        <p className={`ib-in rounded-2xl px-5 py-3 text-sm [animation-delay:.3s] ${status.tone}`}>
          {sp.nuevo && pending ? "Transferí el total y mandanos el comprobante para confirmar tu pedido." : status.text}
        </p>
      </header>

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-14">
        <div className="flex flex-col gap-8">
          {pending && (
            <section className="flex flex-col gap-6 rounded-3xl bg-arena p-6 sm:p-8" aria-labelledby="pay-title">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <h2 id="pay-title" className="font-display text-2xl">
                  1 · Transferí
                </h2>
                <span className="font-display text-3xl tabular-nums">{formatARS(order.total)}</span>
              </div>
              {bankRows.length ? (
                <dl className="flex flex-col divide-y divide-linea rounded-2xl bg-espuma/80 px-4">
                  {bankRows.map(([k, v, copy]) => (
                    <div key={k} className="flex items-center justify-between gap-3 py-3">
                      <dt className="text-sm text-marea-suave">{k}</dt>
                      <dd className="flex min-w-0 items-center gap-3">
                        <span className="truncate font-medium tabular-nums">{v}</span>
                        {copy && <CopyButton value={v} label={k} />}
                      </dd>
                    </div>
                  ))}
                  <div className="flex items-center justify-between gap-3 py-3">
                    <dt className="text-sm text-marea-suave">Monto</dt>
                    <dd className="flex items-center gap-3">
                      <span className="font-medium tabular-nums">{formatARS(order.total)}</span>
                      <CopyButton value={String(order.total)} label="monto" />
                    </dd>
                  </div>
                </dl>
              ) : (
                <p className="text-sm">Te mandamos los datos para transferir por mail o WhatsApp en un rato.</p>
              )}
              {bank?.extraInstructions && <p className="text-sm font-light whitespace-pre-line">{bank.extraInstructions}</p>}
              {order.expiresAt && (
                <p className="text-sm">
                  Te reservamos el stock hasta el <strong>{dateAR(order.expiresAt)}</strong>.
                </p>
              )}

              <h2 className="mt-2 font-display text-2xl">2 · Mandanos el comprobante</h2>
              {proofs.length > 0 && (
                <p className="rounded-2xl bg-laguna-clara/60 px-4 py-3 text-sm">
                  Recibimos {proofs.length === 1 ? "tu comprobante" : `${proofs.length} comprobantes`}. {proofs.length === 1 ? "Lo" : "Los"} estamos revisando.
                </p>
              )}
              <ProofUpload action={uploadProofAction.bind(null, order.number, sp.t ?? "")} />
              {wa && (
                <a
                  href={`https://wa.me/${wa}?text=${waText}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ib-btn label flex h-13 items-center justify-center gap-3 rounded-full border border-marea hover:bg-marea hover:text-espuma"
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2c-1.5 0-3-.4-4.3-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.4.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.8 11.9 11.9 0 0 0 4.6 4c1.7.7 2.4.8 3.2.7.5-.1 1.5-.6 1.8-1.2.2-.6.2-1.1.1-1.2l-.5-.2z" />
                  </svg>
                  Mandarlo por WhatsApp
                </a>
              )}
            </section>
          )}

          {order.status === "SHIPPED" && order.trackingNumber && (
            <section className="rounded-3xl bg-arena p-6">
              <h2 className="font-display text-2xl">Seguimiento</h2>
              <p className="mt-2 text-sm">
                Número: <strong>{order.trackingNumber}</strong>
              </p>
              {order.trackingUrl && /^https?:\/\//.test(order.trackingUrl) && (
                <a href={order.trackingUrl} target="_blank" rel="noopener noreferrer" className="ib-underline mt-2 inline-block text-sm">
                  Seguir el envío
                </a>
              )}
            </section>
          )}

          <section className="flex flex-col gap-3 text-sm">
            <h2 className="font-display text-2xl">Entrega</h2>
            {order.shippingMethod === "PICKUP" ? (
              <p className="font-light">
                Retiro en {shipping.pickupAddress}. {shipping.pickupInstructions}
              </p>
            ) : (
              <p className="font-light">
                {order.street} {order.streetNumber}
                {order.apartment ? `, ${order.apartment}` : ""} · {order.city}, {order.province} ({order.zip})
              </p>
            )}
            <p className="font-light text-marea-suave">
              {order.customerName} · {order.email} · {order.phone}
            </p>
          </section>
        </div>

        <aside className="flex flex-col gap-5 self-start rounded-3xl border border-linea p-6 lg:sticky lg:top-28">
          <h2 className="font-display text-2xl">Detalle</h2>
          <ul className="flex flex-col gap-4">
            {parents.map((i) => (
              <li key={i.id} className="flex justify-between gap-3 text-sm">
                <div className="flex min-w-0 flex-col">
                  <span className="font-medium">
                    {i.name} × {i.quantity}
                  </span>
                  <span className="font-light text-marea-suave">{i.optionsLabel}</span>
                </div>
                <span className="tabular-nums">{formatARS(i.lineTotal)}</span>
              </li>
            ))}
          </ul>
          <div className="flex flex-col gap-2 border-t border-linea pt-4 text-sm">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span className="tabular-nums">{formatARS(order.subtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span>Envío{order.shippingZone ? ` · ${order.shippingZone}` : ""}</span>
              <span className="tabular-nums">{order.shippingCost ? formatARS(order.shippingCost) : "Sin cargo"}</span>
            </div>
            <div className="mt-2 flex justify-between text-lg">
              <span>Total</span>
              <span className="tabular-nums">{formatARS(order.total)}</span>
            </div>
          </div>
          <Wave stroke="#3F94A6" height={18} className="opacity-50" />
          <p className="text-xs font-light text-marea-suave">
            Guardá este link para volver a ver tu pedido. También te lo mandamos por mail: si no lo encontrás, fijate en spam o promociones.
          </p>
          <Link href="/productos" className="ib-underline self-start text-sm">
            Seguir mirando
          </Link>
        </aside>
      </div>
    </div>
  );
}
