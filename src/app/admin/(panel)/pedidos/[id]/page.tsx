import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { NotesForm, OrderActions } from "@/components/admin/order-actions";
import { Badge, Card, PageHeader } from "@/components/admin/ui";
import { formatARS } from "@/lib/money";
import { requireAdmin } from "@/server/auth/session";
import { ORDER_STATUS_LABELS } from "@/server/db/enums";
import { getOrderById } from "@/server/orders/service";
import { cancelAction, deliverAction, markPaidAction, notesAction, shipAction } from "../actions";
import { TONES } from "../tones";

export const metadata: Metadata = { title: "Pedido" };

const dt = new Intl.DateTimeFormat("es-AR", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Argentina/Buenos_Aires" });

export default async function OrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const full = await getOrderById(id);
  if (!full) notFound();
  const { order, items, proofs, events } = full;
  const wa = order.phone.replace(/\D/g, "");

  return (
    <div className="flex max-w-6xl flex-col gap-6">
      <PageHeader
        back={{ href: "/admin/pedidos", label: "Pedidos" }}
        title={`Pedido ${order.number}`}
        actions={<Badge tone={TONES[order.status]}>{ORDER_STATUS_LABELS[order.status]}</Badge>}
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex flex-col gap-6">
          <Card title="Productos">
            <ul className="flex flex-col divide-y divide-linea">
              {items.map((i) => (
                <li key={i.id} className={`flex justify-between gap-4 py-3 text-sm ${i.parentId ? "pl-6 text-marea-suave" : ""}`}>
                  <div className="flex flex-col">
                    <span className={i.parentId ? "" : "font-medium"}>
                      {i.parentId ? "↳ " : ""}
                      {i.name} × {i.quantity}
                    </span>
                    <span className="text-marea-suave">{i.optionsLabel}</span>
                  </div>
                  {!i.parentId && <span className="tabular-nums">{formatARS(i.lineTotal)}</span>}
                </li>
              ))}
            </ul>
            <dl className="mt-4 flex flex-col gap-1 border-t border-linea pt-4 text-sm">
              <div className="flex justify-between">
                <dt>Subtotal</dt>
                <dd className="tabular-nums">{formatARS(order.subtotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt>Envío {order.shippingZone ? `(${order.shippingZone})` : order.shippingMethod === "PICKUP" ? "(retiro)" : ""}</dt>
                <dd className="tabular-nums">{formatARS(order.shippingCost)}</dd>
              </div>
              <div className="flex justify-between text-base font-medium">
                <dt>Total</dt>
                <dd className="tabular-nums">{formatARS(order.total)}</dd>
              </div>
            </dl>
          </Card>

          <Card title="Comprobantes">
            {proofs.length ? (
              <ul className="flex flex-col gap-2 text-sm">
                {proofs.map((p) => (
                  <li key={p.id}>
                    <a href={`/admin/comprobantes/${p.id}`} target="_blank" rel="noopener" className="underline underline-offset-4">
                      {p.originalName}
                    </a>{" "}
                    <span className="text-marea-suave">· {dt.format(p.createdAt)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-marea-suave">Todavía no subió comprobante. Puede que te lo mande por WhatsApp.</p>
            )}
          </Card>

          <Card title="Clienta y entrega">
            <div className="grid gap-4 text-sm sm:grid-cols-2">
              <div className="flex flex-col gap-1">
                <span className="font-medium">{order.customerName}</span>
                <a href={`mailto:${order.email}`} className="underline underline-offset-4">
                  {order.email}
                </a>
                <span>
                  {order.phone}
                  {wa && (
                    <>
                      {" · "}
                      <a href={`https://wa.me/${wa.startsWith("54") ? wa : `54${wa}`}`} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">
                        WhatsApp
                      </a>
                    </>
                  )}
                </span>
                {order.dni && <span>DNI {order.dni}</span>}
              </div>
              <div className="flex flex-col gap-1">
                {order.shippingMethod === "PICKUP" ? (
                  <span className="font-medium">Retira en el showroom</span>
                ) : (
                  <>
                    <span className="font-medium">Envío · {order.shippingZone}</span>
                    <span>
                      {order.street} {order.streetNumber}
                      {order.apartment ? `, ${order.apartment}` : ""}
                    </span>
                    <span>
                      {order.city}, {order.province} · CP {order.zip}
                    </span>
                  </>
                )}
              </div>
              {order.customerNotes && <p className="rounded-xl bg-arena/60 p-3 sm:col-span-2">“{order.customerNotes}”</p>}
            </div>
          </Card>

          <Card title="Historial">
            <ol className="flex flex-col gap-2 text-sm">
              {events.map((e) => (
                <li key={e.id} className="flex flex-wrap gap-x-2">
                  <span className="text-marea-suave">{dt.format(e.createdAt)}</span>
                  <span>{e.toStatus ? ORDER_STATUS_LABELS[e.toStatus] : ""}</span>
                  {e.note && <span className="text-marea-suave">· {e.note}</span>}
                  <span className="text-marea-suave">· {e.actor.replace(/^admin:.*/, "vos")}</span>
                </li>
              ))}
            </ol>
          </Card>
        </div>

        <div className="flex flex-col gap-6">
          <Card title="Acciones">
            {order.status === "PENDING_PAYMENT" && order.expiresAt && <p className="mb-4 text-sm">Vence: {dt.format(order.expiresAt)}</p>}
            <OrderActions
              status={order.status}
              hasProofs={proofs.length > 0}
              tracking={{ number: order.trackingNumber ?? "", url: order.trackingUrl ?? "" }}
              actions={{
                paid: markPaidAction.bind(null, order.id),
                cancel: cancelAction.bind(null, order.id),
                ship: shipAction.bind(null, order.id),
                deliver: deliverAction.bind(null, order.id),
              }}
            />
          </Card>
          <Card title="Notas internas">
            <NotesForm action={notesAction.bind(null, order.id)} initial={order.internalNotes ?? ""} />
          </Card>
        </div>
      </div>
    </div>
  );
}
