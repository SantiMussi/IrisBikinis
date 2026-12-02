import { formatARS } from "@/lib/money";

export function Price({
  price,
  maxPrice,
  compareAtPrice,
  className = "",
}: {
  price: number;
  maxPrice?: number;
  compareAtPrice?: number | null;
  className?: string;
}) {
  return (
    <span className={`inline-flex flex-wrap items-baseline gap-x-2 tabular-nums ${className}`}>
      {maxPrice && maxPrice > price ? <span>Desde {formatARS(price)}</span> : <span>{formatARS(price)}</span>}
      {compareAtPrice && compareAtPrice > price ? (
        <s className="text-[0.85em] text-marea-suave">
          <span className="sr-only">Antes </span>
          {formatARS(compareAtPrice)}
        </s>
      ) : null}
    </span>
  );
}
