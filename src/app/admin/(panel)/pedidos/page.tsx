import type { Metadata } from "next";
import Link from "next/link";
import { Badge, PageHeader } from "@/components/admin/ui";
import { formatARS } from "@/lib/money";
import { requireAdmin } from "@/server/auth/session";
import { ORDER_STATUS_LABELS, ORDER_STATUSES, type OrderStatus } from "@/server/db/enums";
import { listOrdersAdmin } from "@/server/orders/service";
import { TONES } from "./tones";

export const metadata: Metadata = { title: "Pedidos" };


const dt = new Intl.DateTimeFormat("es-AR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: "America/Argentina/Buenos_Aires" });

export default async function OrdersPage({ searchParams }: { searchParams: Promise<{ estado?: string; q?: string }> }) {
  await requireAdmin();
  const sp = await searchParams;
  const status = (ORDER_STATUSES as readonly string[]).includes(sp.estado ?? "") ? (sp.estado as OrderStatus) : "ALL";
  const q = (sp.q ?? "").trim().slice(0, 80);
  const rows = await listOrdersAdmin({ status, q });
  const tabs = [{ value: "ALL", label: "Todos" }, ...ORDER_STATUSES.map((s) => ({ value: s, label: ORDER_STATUS_LABELS[s] }))];

  return (
    <div className="flex max-w-6xl flex-col gap-6">
      <PageHeader eyebrow="Ventas" title="Pedidos" />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav aria-label="Filtrar por estado" className="flex gap-1 overflow-x-auto">
          {tabs.map((t) => {
            const params = new URLSearchParams();
            if (q) params.set("q", q);
            if (t.value !== "ALL") params.set("estado", t.value);
            const qs = params.toString();
            return (
              <Link
                key={t.value}
                href={qs ? `/admin/pedidos?${qs}` : "/admin/pedidos"}
                aria-current={status === t.value ? "page" : undefined}
                className={`rounded-full px-4 py-2 text-sm whitespace-nowrap transition ${status === t.value ? "bg-marea text-espuma" : "hover:bg-arena"}`}
              >
                {t.label}
              </Link>
            );
          })}
        </nav>
        <form className="flex gap-2" role="search">
          {status !== "ALL" && <input type="hidden" name="estado" value={status} />}
          <label htmlFor="q" className="sr-only">
            Buscar
          </label>
          <input id="q" name="q" defaultValue={q} placeholder="Número, nombre o mail" className="h-10 w-56 rounded-full border border-linea bg-white px-4 text-sm outline-none focus:border-marea" />
        </form>
      </div>

      {rows.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-linea p-12 text-center font-display text-2xl">
          {q || status !== "ALL" ? "No hay pedidos con ese filtro" : "Todavía no hay pedidos"}
        </p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-linea bg-white">
          <table className="w-full text-sm">
            <thead className="bg-arena/60 text-left">
              <tr>
                <th className="px-4 py-3 font-medium">Pedido</th>
                <th className="px-4 py-3 font-medium">Clienta</th>
                <th className="px-4 py-3 font-medium">Estado</th>
                <th className="px-4 py-3 font-medium">Entrega</th>
                <th className="px-4 py-3 text-right font-medium">Total</th>
                <th className="px-4 py-3 font-medium">Fecha</th>
                <th className="px-4 py-3">
                  <span className="sr-only">Abrir</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((o) => (
                <tr key={o.id} className="relative border-t border-linea transition-colors hover:bg-arena/40">
                  <td className="px-4 py-3">
                    {/* El link cubre toda la fila: se abre el pedido tocando en cualquier lado. */}
                    <Link href={`/admin/pedidos/${o.id}`} className="font-medium underline underline-offset-4 after:absolute after:inset-0 after:content-['']">
                      {o.number}
                    </Link>
                  </td>
                  <td className="px-4 py-3">{o.customerName}</td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge tone={TONES[o.status]}>{ORDER_STATUS_LABELS[o.status]}</Badge>
                      {o.status === "PENDING_PAYMENT" && o.proofs > 0 && <Badge tone="green">Comprobante</Badge>}
                    </div>
                  </td>
                  <td className="px-4 py-3">{o.shippingMethod === "PICKUP" ? "Retiro" : "Envío"}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{formatARS(o.total)}</td>
                  <td className="px-4 py-3 whitespace-nowrap text-marea-suave">{dt.format(o.createdAt)}</td>
                  <td className="px-4 py-3 text-right text-marea-suave" aria-hidden="true">
                    Ver →
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
