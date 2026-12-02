import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Badge, ButtonLink, PageHeader } from "@/components/admin/ui";
import { formatARS } from "@/lib/money";
import { requireAdmin } from "@/server/auth/session";
import { listProductsAdmin } from "@/server/catalog/admin";
import { KIND_LABELS, PRODUCT_STATUSES, STATUS_LABELS, type ProductStatus } from "@/server/db/enums";
import { getSettings } from "@/server/settings";

export const metadata: Metadata = { title: "Productos" };

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; estado?: string; borrado?: string }>;
}) {
  await requireAdmin();
  const sp = await searchParams;
  const status = (PRODUCT_STATUSES as readonly string[]).includes(sp.estado ?? "") ? (sp.estado as ProductStatus) : "ALL";
  const q = (sp.q ?? "").slice(0, 80);
  const [rows, { lowStockThreshold }] = await Promise.all([listProductsAdmin({ q, status }), getSettings("orders")]);

  const tabs = [{ value: "ALL", label: "Todos" }, ...PRODUCT_STATUSES.map((s) => ({ value: s, label: STATUS_LABELS[s] }))];

  return (
    <div className="flex max-w-6xl flex-col gap-6">
      <PageHeader
        eyebrow="Catálogo"
        title="Productos"
        actions={<ButtonLink href="/admin/productos/nuevo">+ Nuevo producto</ButtonLink>}
      />
      {sp.borrado && (
        <p role="status" className="rounded-xl bg-laguna-clara/60 px-4 py-3 text-sm">
          Producto borrado.
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav aria-label="Filtrar por estado" className="flex gap-1 overflow-x-auto">
          {tabs.map((t) => {
            const active = status === t.value;
            const params = new URLSearchParams();
            if (q) params.set("q", q);
            if (t.value !== "ALL") params.set("estado", t.value);
            const qs = params.toString();
            return (
              <Link
                key={t.value}
                href={qs ? `/admin/productos?${qs}` : "/admin/productos"}
                aria-current={active ? "page" : undefined}
                className={`rounded-full px-4 py-2 text-sm whitespace-nowrap transition ${
                  active ? "bg-marea text-espuma" : "hover:bg-arena"
                }`}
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
          <input
            id="q"
            name="q"
            defaultValue={q}
            placeholder="Buscar por nombre"
            className="h-10 w-56 rounded-full border border-linea bg-white px-4 text-sm outline-none focus:border-marea"
          />
        </form>
      </div>

      {rows.length === 0 ? (
        <div className="flex flex-col items-center gap-4 rounded-2xl border border-dashed border-linea p-12 text-center">
          <p className="font-display text-2xl">
            {q || status !== "ALL" ? "No hay productos con ese filtro" : "Todavía no hay productos"}
          </p>
          {!q && status === "ALL" && <ButtonLink href="/admin/productos/nuevo">Cargar el primero</ButtonLink>}
        </div>
      ) : (
        <ul className="flex flex-col divide-y divide-linea overflow-hidden rounded-2xl border border-linea bg-espuma">
          {rows.map((p) => {
            const composed = p.kind === "SET" && p.setMode === "COMPOSED";
            const low = !composed && p.stock <= lowStockThreshold;
            const tone = p.status === "ACTIVE" ? "green" : p.status === "DRAFT" ? "gray" : "amber";
            return (
              <li key={p.id}>
                <Link href={`/admin/productos/${p.id}`} className="flex items-center gap-4 p-3 transition hover:bg-arena/50 sm:p-4">
                  <div className="relative h-16 w-13 shrink-0 overflow-hidden rounded-md bg-arena">
                    {p.imagePath && <Image src={`/media/${p.imagePath}`} alt="" fill sizes="52px" className="object-cover" />}
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <span className="truncate font-medium">{p.name}</span>
                    <span className="text-xs text-marea-suave">
                      {KIND_LABELS[p.kind]}
                      {p.categoryName ? ` · ${p.categoryName}` : ""}
                      {!composed && ` · ${p.variantCount} ${p.variantCount === 1 ? "variante" : "variantes"}`}
                    </span>
                  </div>
                  <div className="hidden flex-col items-end gap-1 text-sm sm:flex">
                    <span className="tabular-nums">{formatARS(p.price)}</span>
                    {composed ? (
                      <span className="text-xs text-marea-suave">Stock de las partes</span>
                    ) : (
                      <span className={`text-xs ${low ? "text-alerta" : "text-marea-suave"}`}>{p.stock} disponibles</span>
                    )}
                  </div>
                  <Badge tone={tone}>{STATUS_LABELS[p.status]}</Badge>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
