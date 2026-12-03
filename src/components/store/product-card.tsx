import Image from "next/image";
import Link from "next/link";
import type { ProductCard as Card } from "@/server/catalog/public";
import { ProductPlaceholder } from "./art";
import { Price } from "./price";

const SIZES = "(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw";

export function ProductCard({ product, priority = false, reveal = true }: { product: Card; priority?: boolean; reveal?: boolean }) {
  const [first, second] = product.images;
  const onSale = !product.soldOut && product.compareAtPrice != null && product.compareAtPrice > product.price;
  return (
    <Link href={`/productos/${product.slug}`} data-vt className={`ib-card group flex flex-col gap-3 ${reveal ? "ib-reveal" : ""}`}>
      <div data-vt-photo className="relative aspect-[4/5] overflow-hidden rounded-[2px] bg-arena">
        {first ? (
          <>
            <Image src={`/media/${first.path}`} alt={first.alt || product.name} fill priority={priority} sizes={SIZES} className="ib-card-img object-cover" />
            {second && <Image src={`/media/${second.path}`} alt="" fill sizes={SIZES} className="ib-card-img ib-card-alt object-cover" />}
          </>
        ) : (
          <div className="ib-card-img absolute inset-0">
            <ProductPlaceholder kind={product.kind} seed={product.id} />
          </div>
        )}
        <div className="absolute top-3 left-3 flex gap-1.5">
          {product.isNew && !product.soldOut && <span className="label rounded-full bg-espuma px-2.5 py-1.5 text-[10px]">Nuevo</span>}
          {product.soldOut && <span className="label rounded-full bg-marea px-2.5 py-1.5 text-[10px] text-espuma">Agotado</span>}
          {onSale && <span className="label rounded-full bg-concha px-2.5 py-1.5 text-[10px]">Oferta</span>}
        </div>
        <span className="ib-quick label absolute inset-x-3 bottom-3 hidden rounded-full bg-espuma py-3 text-center text-[11px] md:block">
          {product.soldOut ? "Ver producto" : "Elegir talle"}
        </span>
      </div>
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="font-display text-lg leading-tight">{product.name}</h3>
        <Price price={product.price} maxPrice={product.maxPrice} className="shrink-0 text-sm" />
      </div>
      {product.colors.length > 0 && (
        <div className="-mt-1 flex items-center gap-1.5" aria-label={`Colores: ${product.colors.map((c) => c.label).join(", ")}`}>
          {product.colors.slice(0, 5).map((c) => (
            <span key={c.label} className="size-3 rounded-full border border-[#d5cdbe]" style={{ background: c.hex ?? "#f1ece0" }} />
          ))}
          {product.colors.length > 5 && <span className="text-xs text-marea-suave">+{product.colors.length - 5}</span>}
        </div>
      )}
    </Link>
  );
}

const GRID = "grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 md:grid-cols-3 lg:grid-cols-4";

export function ProductGrid({ products, priorityCount = 0 }: { products: Card[]; priorityCount?: number }) {
  return (
    <div className={GRID}>
      {products.map((p, i) => (
        <ProductCard key={p.id} product={p} priority={i < priorityCount} />
      ))}
    </div>
  );
}

export function ProductGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className={GRID} aria-busy="true" aria-label="Cargando productos">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="flex flex-col gap-3">
          <div className="ib-skeleton aspect-[4/5] rounded-[2px]" />
          <div className="ib-skeleton h-4 w-2/3 rounded" />
          <div className="ib-skeleton h-3 w-1/3 rounded" />
        </div>
      ))}
    </div>
  );
}
