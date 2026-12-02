import type { Metadata } from "next";
import Link from "next/link";
import { Badge, Card } from "@/components/admin/ui";
import { formatARS } from "@/lib/money";
import { requireAdmin } from "@/server/auth/session";
import { getDashboard } from "@/server/dashboard";
import { ORDER_STATUS_LABELS } from "@/server/db/enums";
import { getSettings } from "@/server/settings";
import { TONES } from "./pedidos/tones";

export const metadata: Metadata = { title: "Inicio" };

const dayFmt = new Intl.DateTimeFormat("es-AR", { day: "numeric", month: "short", timeZone: "UTC" });

function Stat({ label, value, hint, href }: { label: string; value: string; hint?: string; href?: string }) {
  const body = (
    <div className="flex h-full flex-col gap-2 rounded-2xl border border-linea bg-white p-5 transition hover:border-marea">
      <span className="text-sm text-marea-suave">{label}</span>
      <span className="font-display text-3xl tabular-nums">{value}</span>
      {hint && <span className="text-xs text-marea-suave">{hint}</span>}
    </div>
  );
  return href ? <Link href={href}>{body}</Link> : body;
}

function SalesChart({ series }: { series: { day: string; total: number }[] }) {
  const max = Math.max(...series.map((s) => s.total), 1);
  const total = series.reduce((a, s) => a + s.total, 0);
  return (
    <figure className="flex flex-col gap-3">
      <div className="flex h-36 items-end gap-[3px]" role="img" aria-label={`Ventas de los últimos 30 días: ${formatARS(total)} en total`}>
        {series.map((s) => (
          <div key={s.day} className="group relative flex h-full flex-1 items-end">
            <div
              className={`w-full rounded-t-[3px] transition-colors ${s.total ? "bg-laguna group-hover:bg-laguna-honda" : "bg-arena"}`}
              style={{ height: s.total ? `${Math.max((s.total / max) * 100, 4)}%` : "3px" }}
            />
            <span className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden -translate-x-1/2 rounded-md bg-marea px-2 py-1 text-[11px] whitespace-nowrap text-espuma group-hover:block">
              {dayFmt.format(new Date(s.day))} · {formatARS(s.total)}
            </span>
          </div>
        ))}
      </div>
      <figcaption className="flex justify-between text-xs text-marea-suave">
        <span>{dayFmt.format(new Date(series[0]!.day))}</span>
        <span>Hoy</span>
      </figcaption>
    </figure>
  );
}

export default async function AdminHome() {
  const admin = await requireAdmin();
  const firstName = admin.name.split(" ")[0];
  const { lowStockThreshold } = await getSettings("orders");
  const d = await getDashboard(lowStockThreshold).catch((err) => {
    console.error("[dashboard]", err);
    return null;
  });

  return (
    <div className="flex max-w-6xl flex-col gap-8">
      <header className="flex flex-col gap-2">
        <span className="label text-laguna-honda">Inicio</span>
        <h1 className="font-display text-4xl md:text-5xl">
          Hola, <em className="font-accent text-laguna">{firstName}</em>
        </h1>
      </header>

      {!d ? (
        <p className="rounded-2xl bg-concha/40 p-5 text-sm">No se pudieron cargar los números. Revisá la conexión con la base.</p>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Stat label="Vendido este mes" value={formatARS(d.month.total)} hint={`${d.month.count} ${d.month.count === 1 ? "pedido" : "pedidos"}`} />
            <Stat
              label="Esperando pago"
              value={String(d.pending.count)}
              hint={d.pending.count ? `${formatARS(d.pending.total)} reservados` : "Nada pendiente"}
              href="/admin/pedidos?estado=PENDING_PAYMENT"
            />
            <Stat label="Para despachar" value={String(d.toShip)} hint="Pagados sin enviar" href="/admin/pedidos?estado=PAID" />
            <Stat label="Stock bajo" value={String(d.lowStock.length)} hint={`${lowStockThreshold} o menos disponibles`} href="#stock" />
          </div>

          {d.withProof.length > 0 && (
            <Card title="Comprobantes para revisar" description="Subieron el comprobante: fijate si llegó la plata y marcalos como pagados.">
              <ul className="flex flex-col divide-y divide-linea">
                {d.withProof.map((o) => (
                  <li key={o.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                    <Link href={`/admin/pedidos/${o.id}`} className="font-medium underline-offset-4 hover:underline">
                      {o.number} · {o.customerName}
                    </Link>
                    <span className="tabular-nums">{formatARS(o.total)}</span>
                  </li>
                ))}
              </ul>
            </Card>
          )}

          <Card title="Ventas de los últimos 30 días">
            <SalesChart series={d.series} />
          </Card>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card title="Últimos pedidos">
              {d.recent.length ? (
                <ul className="flex flex-col divide-y divide-linea">
                  {d.recent.map((o) => (
                    <li key={o.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                      <Link href={`/admin/pedidos/${o.id}`} className="min-w-0 truncate underline-offset-4 hover:underline">
                        {o.number} · {o.customerName}
                      </Link>
                      <div className="flex shrink-0 items-center gap-2">
                        <Badge tone={TONES[o.status]}>{ORDER_STATUS_LABELS[o.status]}</Badge>
                        <span className="tabular-nums">{formatARS(o.total)}</span>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-marea-suave">Todavía no hay pedidos.</p>
              )}
            </Card>

            <div id="stock">
              <Card title="Stock bajo" description="Lo disponible ya descuenta lo reservado por pedidos pendientes.">
                {d.lowStock.length ? (
                  <ul className="flex flex-col divide-y divide-linea">
                    {d.lowStock.map((v) => (
                      <li key={v.variantId} className="flex items-center justify-between gap-3 py-3 text-sm">
                        <Link href={`/admin/productos/${v.productId}`} className="min-w-0 truncate underline-offset-4 hover:underline">
                          {v.name}
                          {v.label ? <span className="text-marea-suave"> · {v.label}</span> : null}
                        </Link>
                        <Badge tone={v.available === 0 ? "amber" : "gray"}>{v.available === 0 ? "Agotado" : `Quedan ${v.available}`}</Badge>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-marea-suave">Todo con buen stock.</p>
                )}
              </Card>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
