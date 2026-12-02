import Link from "next/link";
import { Suspense } from "react";
import { KindArt, Wave } from "@/components/store/art";
import { ProductGrid, ProductGridSkeleton } from "@/components/store/product-card";
import { getFacets, listProducts, SORTS, type CatalogFilters, type SortKey } from "@/server/catalog/public";
import { PRODUCT_KINDS, type ProductKind } from "@/server/db/enums";
import { SortSelect } from "./sort-select";

export type SearchParams = Record<string, string | string[] | undefined>;

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() || undefined;
const int = (v: string | undefined) => {
  const n = v ? Number.parseInt(v.replace(/\D/g, ""), 10) : NaN;
  return Number.isFinite(n) && n >= 0 ? n : undefined;
};

/** Traduce la URL a filtros válidos: lo que no se reconoce se ignora. */
export function parseFilters(sp: SearchParams): CatalogFilters {
  const tipo = one(sp.tipo);
  const orden = one(sp.orden);
  return {
    kind: PRODUCT_KINDS.includes(tipo as ProductKind) ? (tipo as ProductKind) : undefined,
    size: one(sp.talle)?.slice(0, 40),
    color: one(sp.color)?.slice(0, 40),
    minPrice: int(one(sp.min)),
    maxPrice: int(one(sp.max)),
    sort: orden && orden in SORTS ? (orden as SortKey) : "destacados",
  };
}

const KIND_FILTERS: { kind: ProductKind; label: string }[] = [
  { kind: "TOP", label: "Tops" },
  { kind: "BOTTOM", label: "Bombachas" },
  { kind: "ONE_PIECE", label: "Enterizas" },
  { kind: "SET", label: "Conjuntos" },
];

function hrefWith(pathname: string, sp: SearchParams, changes: Record<string, string | undefined>) {
  const next = new URLSearchParams();
  for (const [k, v] of Object.entries(sp)) {
    const val = one(v);
    if (val) next.set(k, val);
  }
  for (const [k, v] of Object.entries(changes)) {
    if (v === undefined || next.get(k) === v) next.delete(k);
    else next.set(k, v);
  }
  const qs = next.toString();
  return qs ? `${pathname}?${qs}` : pathname;
}

function Chip({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      scroll={false}
      aria-current={active ? "true" : undefined}
      className={`inline-flex min-h-10 items-center gap-2 rounded-full border px-4 text-sm transition ${
        active ? "border-marea bg-marea text-espuma" : "border-linea hover:border-marea"
      }`}
    >
      {children}
    </Link>
  );
}

type Facets = Awaited<ReturnType<typeof getFacets>>;

function Filters({ pathname, sp, filters, lockKind, facets }: { pathname: string; sp: SearchParams; filters: CatalogFilters; lockKind: boolean; facets: Facets }) {
  const hasAny = filters.kind || filters.size || filters.color || filters.minPrice != null || filters.maxPrice != null;
  return (
    <div className="flex flex-col gap-6">
      {!lockKind && (
        <fieldset className="flex flex-col gap-3">
          <legend className="label mb-3 text-[11px] text-marea-suave">Tipo</legend>
          <div className="flex flex-wrap gap-2">
            {KIND_FILTERS.map((k) => (
              <Chip key={k.kind} href={hrefWith(pathname, sp, { tipo: k.kind })} active={filters.kind === k.kind}>
                {k.label}
              </Chip>
            ))}
          </div>
        </fieldset>
      )}
      {facets.sizes.length > 0 && (
        <fieldset className="flex flex-col gap-3">
          <legend className="label mb-3 text-[11px] text-marea-suave">Talle</legend>
          <div className="flex flex-wrap gap-2">
            {facets.sizes.map((s) => (
              <Chip key={s} href={hrefWith(pathname, sp, { talle: s })} active={filters.size === s}>
                {s}
              </Chip>
            ))}
          </div>
        </fieldset>
      )}
      {facets.colors.length > 0 && (
        <fieldset className="flex flex-col gap-3">
          <legend className="label mb-3 text-[11px] text-marea-suave">Color</legend>
          <div className="flex flex-wrap gap-2">
            {facets.colors.map((c) => (
              <Chip key={c.label} href={hrefWith(pathname, sp, { color: c.label })} active={filters.color === c.label}>
                <span className="size-3.5 rounded-full border border-[#d5cdbe]" style={{ background: c.hex ?? "#f1ece0" }} aria-hidden="true" />
                {c.label}
              </Chip>
            ))}
          </div>
        </fieldset>
      )}
      <form method="get" action={pathname} className="flex flex-col gap-3">
        <span className="label text-[11px] text-marea-suave">Precio</span>
        {Object.entries(sp).map(([k, v]) =>
          k === "min" || k === "max" || !one(v) ? null : <input key={k} type="hidden" name={k} value={one(v)} />,
        )}
        <div className="flex items-center gap-2">
          <input name="min" inputMode="numeric" placeholder="Desde $" defaultValue={filters.minPrice ?? ""} aria-label="Precio mínimo" className="w-full min-w-0 rounded-full border border-linea bg-espuma px-4 py-2 text-sm" />
          <span aria-hidden="true">–</span>
          <input name="max" inputMode="numeric" placeholder="Hasta $" defaultValue={filters.maxPrice ?? ""} aria-label="Precio máximo" className="w-full min-w-0 rounded-full border border-linea bg-espuma px-4 py-2 text-sm" />
          <button type="submit" className="ib-btn shrink-0 rounded-full bg-marea px-4 py-2 text-sm text-espuma">
            OK
          </button>
        </div>
      </form>
      {hasAny && (
        <Link href={hrefWith(pathname, {}, { orden: one(sp.orden) })} scroll={false} className="ib-underline self-start text-sm">
          Limpiar filtros
        </Link>
      )}
    </div>
  );
}

async function Results({ filters }: { filters: CatalogFilters }) {
  const products = await listProducts(filters);
  if (!products.length) {
    return (
      <div className="flex flex-col items-center gap-4 py-20 text-center">
        <KindArt kind={filters.kind ?? "TOP"} className="ib-float w-24 text-laguna" />
        <p className="font-display text-2xl">No encontramos modelos con esos filtros</p>
        <p className="text-sm font-light text-marea-suave">Probá con otro talle o color.</p>
      </div>
    );
  }
  return (
    <>
      <p className="text-sm font-light text-marea-suave" aria-live="polite">
        {products.length} {products.length === 1 ? "modelo" : "modelos"}
      </p>
      <ProductGrid products={products} priorityCount={4} />
    </>
  );
}

export async function CatalogView({
  title,
  intro,
  pathname,
  sp,
  base = {},
}: {
  title: string;
  intro?: string | null;
  pathname: string;
  sp: SearchParams;
  base?: CatalogFilters;
}) {
  const parsed = parseFilters(sp);
  const filters: CatalogFilters = { ...parsed, ...base };
  const lockKind = Boolean(base.kind);
  const key = JSON.stringify(filters);
  const facets = await getFacets();
  const filterPanel = <Filters pathname={pathname} sp={sp} filters={filters} lockKind={lockKind} facets={facets} />;

  return (
    <div className="mx-auto flex max-w-[1320px] flex-col gap-8 px-4 pt-10 pb-24 sm:px-[clamp(16px,4vw,48px)]">
      <header className="flex flex-col gap-3">
        <h1 className="ib-rise font-display text-[clamp(40px,6vw,76px)] leading-none">{title}</h1>
        {intro && <p className="ib-in max-w-xl font-light text-marea-suave [animation-delay:.4s]">{intro}</p>}
        <Wave stroke="#3F94A6" height={20} className="mt-2 max-w-[240px] opacity-60" />
      </header>

      <div className="grid gap-8 lg:grid-cols-[260px_1fr] lg:gap-12">
        <aside className="lg:sticky lg:top-28 lg:self-start">
          <details className="group rounded-2xl border border-linea p-4 lg:hidden">
            <summary className="label flex cursor-pointer list-none items-center justify-between text-xs">
              Filtrar
              <span className="text-lg transition group-open:rotate-45" aria-hidden="true">
                +
              </span>
            </summary>
            <div className="mt-5">{filterPanel}</div>
          </details>
          <div className="hidden lg:block">{filterPanel}</div>
        </aside>
        <div className="flex min-w-0 flex-col gap-5">
          <div className="flex justify-end">
            <SortSelect options={SORTS} value={filters.sort ?? "destacados"} />
          </div>
          <Suspense key={key} fallback={<ProductGridSkeleton />}>
            <Results filters={filters} />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
