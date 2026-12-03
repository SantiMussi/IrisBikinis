"use client";

import { flyToCart } from "../cart/fly";
import { useEffect, useMemo, useRef, useState } from "react";
import { formatARS } from "@/lib/money";
import type { PublicOption, PublicVariant, PurchasablePart } from "@/server/catalog/public";
import { KIND_LABELS, type ProductKind } from "@/server/db/enums";
import { cart } from "../cart/cart-store";
import { Gallery, type GalleryImage } from "./gallery";

type Img = GalleryImage & { optionValueId: number | null };
type Selection = Record<number, number>; // optionId → valueId

export type ProductViewProps = {
  product: {
    id: number;
    slug: string;
    name: string;
    kind: ProductKind;
    composed: boolean;
    price: number;
    compareAtPrice: number | null;
  };
  images: Img[];
  parts: PurchasablePart[];
  sizeGuide: { columns: string[]; rows: string[][] } | null;
  lowStock: number;
  children?: React.ReactNode;
};

const matches = (v: PublicVariant, sel: Selection, skipOption?: number, options?: PublicOption[]) =>
  Object.entries(sel).every(([optId, valueId]) => {
    if (Number(optId) === skipOption) return true;
    // El valor elegido tiene que estar en la variante (si la opción todavía existe).
    if (options && !options.some((o) => o.id === Number(optId))) return true;
    return v.valueIds.includes(valueId);
  });

function initialSelection(part: PurchasablePart): Selection {
  const sel: Selection = {};
  for (const o of part.options) if (o.values.length === 1) sel[o.id] = o.values[0]!.id;
  // Color: arrancar con el primero que tenga stock, así las fotos coinciden.
  const color = part.options.find((o) => o.isColor && o.values.length > 1);
  if (color) {
    const first = color.values.find((val) => part.variants.some((v) => v.available > 0 && v.valueIds.includes(val.id)));
    if (first) sel[color.id] = first.id;
  }
  return sel;
}

function selectedVariant(part: PurchasablePart, sel: Selection) {
  if (part.options.some((o) => sel[o.id] == null)) return null;
  return part.variants.find((v) => part.options.every((o) => v.valueIds.includes(sel[o.id]!))) ?? null;
}

function OptionPicker({
  part,
  option,
  selection,
  onPick,
  showGuide,
  error,
}: {
  part: PurchasablePart;
  option: PublicOption;
  selection: Selection;
  onPick: (valueId: number) => void;
  showGuide?: () => void;
  error: boolean;
}) {
  const chosen = option.values.find((v) => v.id === selection[option.id]);
  return (
    <fieldset className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between gap-3">
        <legend className="label text-[11px]">
          {option.name}
          {chosen && <span className="ml-2 tracking-normal text-marea-suave normal-case">· {chosen.label}</span>}
        </legend>
        {showGuide && (
          <button type="button" onClick={showGuide} className="ib-underline text-sm">
            Guía de talles
          </button>
        )}
      </div>
      <div className={`flex flex-wrap gap-2 ${error ? "rounded-2xl ring-1 ring-alerta ring-offset-4 ring-offset-espuma" : ""}`}>
        {option.values.map((val) => {
          const available = part.variants.some((v) => v.available > 0 && v.valueIds.includes(val.id) && matches(v, selection, option.id, part.options));
          const active = selection[option.id] === val.id;
          if (option.isColor) {
            return (
              <button
                key={val.id}
                type="button"
                onClick={() => onPick(val.id)}
                aria-pressed={active}
                aria-label={`${val.label}${available ? "" : " (sin stock)"}`}
                title={val.label}
                className={`relative grid size-11 place-items-center rounded-full transition ${active ? "ring-1 ring-marea ring-offset-2 ring-offset-espuma" : "hover:scale-105"}`}
              >
                <span className="size-8 rounded-full border border-[#d5cdbe]" style={{ background: val.hex ?? "#f1ece0" }} />
                {!available && <span className="absolute h-px w-9 rotate-45 bg-marea/70" aria-hidden="true" />}
              </button>
            );
          }
          return (
            <button
              key={val.id}
              type="button"
              onClick={() => onPick(val.id)}
              aria-pressed={active}
              aria-label={`${val.label}${available ? "" : " (sin stock)"}`}
              className={`min-h-11 min-w-12 rounded-full border px-4 text-sm transition ${
                active ? "border-marea bg-marea text-espuma" : available ? "border-linea hover:border-marea" : "border-linea text-marea-suave/60 line-through"
              }`}
            >
              {val.label}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

export function ProductView({ product, images, parts: initialParts, sizeGuide, lowStock, children }: ProductViewProps) {
  const [availability, setAvailability] = useState<Record<number, number> | null>(null);
  const [selections, setSelections] = useState<Selection[]>(() => initialParts.map(initialSelection));
  const [quantity, setQuantity] = useState(1);
  const [showErrors, setShowErrors] = useState(false);
  const [added, setAdded] = useState(false);
  const guideRef = useRef<HTMLDialogElement>(null);

  // Stock en vivo: al abrir la ficha y al volver a la pestaña.
  useEffect(() => {
    let cancelled = false;
    const load = () =>
      fetch(`/api/stock/${product.id}`, { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((data: Record<number, number> | null) => {
          if (!cancelled && data) setAvailability(data);
        })
        .catch(() => {});
    load();
    const onVisible = () => document.visibilityState === "visible" && load();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [product.id]);

  const parts = useMemo(
    () =>
      availability
        ? initialParts.map((p) => ({ ...p, variants: p.variants.map((v) => ({ ...v, available: availability[v.id] ?? 0 })) }))
        : initialParts,
    [availability, initialParts],
  );

  const chosen = parts.map((p, i) => selectedVariant(p, selections[i]!));
  const complete = chosen.every(Boolean);
  const maxAvailable = complete ? Math.min(...chosen.map((v) => v!.available)) : 0;
  const soldOut = parts.every((p) => p.variants.every((v) => v.available <= 0)) || (product.composed && parts.some((p) => p.variants.every((v) => v.available <= 0)));
  const unitPrice = product.composed ? product.price : (chosen[0]?.price ?? product.price);
  const prices = product.composed ? [product.price] : parts[0]!.variants.map((v) => v.price);
  const minPrice = Math.min(product.price, ...prices);
  const hasRange = !complete && !product.composed && Math.max(...prices) > minPrice;

  // Fotos del color elegido primero (si las hay).
  const colorKey = initialParts
    .flatMap((p, i) => p.options.filter((o) => o.isColor).map((o) => selections[i]![o.id]))
    .filter(Boolean)
    .join(",");
  const gallery = useMemo(() => {
    const colorValueIds = colorKey ? colorKey.split(",").map(Number) : [];
    const ofColor = images.filter((img) => img.optionValueId != null && colorValueIds.includes(img.optionValueId));
    const general = images.filter((img) => img.optionValueId == null);
    const list = ofColor.length ? [...ofColor, ...general] : images;
    return list.map(({ path, alt, width, height }) => ({ path, alt, width, height }));
  }, [images, colorKey]);

  function pick(partIndex: number, optionId: number, valueId: number) {
    setAdded(false);
    setSelections((prev) => prev.map((s, i) => (i === partIndex ? { ...s, [optionId]: valueId } : s)));
    setQuantity(1);
  }

  function addToCart() {
    if (!complete || maxAvailable <= 0) {
      setShowErrors(true);
      return;
    }
    cart.add(
      {
        productId: product.id,
        slug: product.slug,
        name: product.name,
        kind: product.kind,
        image: gallery[0]?.path ?? null,
        unitPrice,
        maxQuantity: maxAvailable,
        parts: parts.map((p, i) => {
          const labels = p.options.map((o) => o.values.find((v) => v.id === selections[i]![o.id])?.label).filter(Boolean);
          const prefix = product.composed ? `${KIND_LABELS[p.kind]}: ` : "";
          return { productId: p.productId, variantId: chosen[i]!.id, label: `${prefix}${labels.join(" · ")}` || "Único" };
        }),
      },
      quantity,
      { open: false },
    );
    setAdded(true);
    // La foto vuela a la bolsita y recién ahí se abre el carrito.
    const photo = Array.from(document.querySelectorAll("[data-vt-target]")).find((el) => el.getClientRects().length > 0) ?? null;
    flyToCart(photo).then(() => cart.open());
  }

  const guideFor = sizeGuide && sizeGuide.rows.length ? () => guideRef.current?.showModal() : undefined;

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-16">
      <div className="lg:sticky lg:top-28 lg:self-start">
        <Gallery images={gallery} name={product.name} kind={product.kind} seed={product.id} />
      </div>

      <div className="flex flex-col gap-7">
        <div className="flex flex-col gap-3">
          <h1 className="ib-rise font-display text-[clamp(36px,4.5vw,56px)] leading-[1.02]">{product.name}</h1>
          <p className="ib-in flex flex-wrap items-baseline gap-x-3 text-xl tabular-nums [animation-delay:.3s]">
            <span>
              {hasRange ? "Desde " : ""}
              {formatARS(complete ? unitPrice : minPrice)}
            </span>
            {product.compareAtPrice != null && product.compareAtPrice > unitPrice && (
              <s className="text-base text-marea-suave">
                <span className="sr-only">Antes </span>
                {formatARS(product.compareAtPrice)}
              </s>
            )}
          </p>
          <p className="text-sm font-light text-marea-suave">Pagás por transferencia · Envíos a todo el país</p>
        </div>

        {parts.map((part, pi) => (
          <div key={part.productId} className={`flex flex-col gap-5 ${product.composed ? "rounded-2xl border border-linea p-5" : ""}`}>
            {product.composed && (
              <div className="flex items-baseline justify-between gap-3">
                <span className="font-display text-xl">{KIND_LABELS[part.kind]}</span>
                <span className="text-sm font-light text-marea-suave">{part.name}</span>
              </div>
            )}
            {part.options.map((option, oi) => (
              <OptionPicker
                key={option.id}
                part={part}
                option={option}
                selection={selections[pi]!}
                onPick={(valueId) => pick(pi, option.id, valueId)}
                showGuide={!option.isColor && oi === part.options.findIndex((o) => !o.isColor) && pi === 0 ? guideFor : undefined}
                error={showErrors && selections[pi]![option.id] == null}
              />
            ))}
          </div>
        ))}

        <div aria-live="polite" className="min-h-5 text-sm">
          {complete && maxAvailable <= 0 && <span className="text-alerta">Sin stock en esta combinación. Probá con otro talle o color.</span>}
          {complete && maxAvailable > 0 && maxAvailable <= lowStock && <span className="text-laguna-honda">¡Quedan {maxAvailable === 1 ? "solo 1" : `solo ${maxAvailable}`}!</span>}
          {showErrors && !complete && <span className="text-alerta">Elegí {product.composed ? "el talle de cada parte" : "talle y color"} para seguir.</span>}
        </div>

        <div className="flex gap-3">
          <div className="flex items-center rounded-full border border-linea">
            <button type="button" aria-label="Uno menos" onClick={() => setQuantity((q) => Math.max(1, q - 1))} className="grid size-13 place-items-center rounded-full hover:bg-arena">
              −
            </button>
            <span className="w-6 text-center tabular-nums" aria-label={`Cantidad: ${quantity}`}>
              {quantity}
            </span>
            <button
              type="button"
              aria-label="Uno más"
              disabled={complete && quantity >= Math.min(maxAvailable, 10)}
              onClick={() => setQuantity((q) => Math.min(q + 1, complete ? Math.min(maxAvailable, 10) : 10))}
              className="grid size-13 place-items-center rounded-full hover:bg-arena disabled:opacity-30"
            >
              +
            </button>
          </div>
          <button
            type="button"
            onClick={addToCart}
            disabled={soldOut || (complete && maxAvailable <= 0)}
            className="ib-btn ib-shine label flex h-13 flex-1 items-center justify-center gap-3 rounded-full bg-laguna-honda text-espuma hover:bg-marea disabled:cursor-not-allowed disabled:bg-marea-suave/40"
          >
            {soldOut ? "Agotado" : added ? "Agregado ✓" : "Agregar al carrito"}
          </button>
        </div>

        {children}
      </div>

      {sizeGuide && sizeGuide.rows.length > 0 && (
        <dialog
          ref={guideRef}
          aria-labelledby="size-guide-title"
          onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
          className="m-auto w-[min(92vw,560px)] rounded-2xl bg-espuma p-0 text-marea backdrop:bg-marea/40"
        >
          <div className="flex flex-col gap-5 p-6">
            <div className="flex items-center justify-between">
              <h2 id="size-guide-title" className="font-display text-2xl">
                Guía de talles
              </h2>
              <button type="button" onClick={() => guideRef.current?.close()} aria-label="Cerrar" className="grid size-11 place-items-center rounded-full text-2xl hover:bg-arena">
                ×
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-linea">
                    {sizeGuide.columns.map((c) => (
                      <th key={c} scope="col" className="label px-2 py-3 text-left text-[11px]">
                        {c}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {sizeGuide.rows.map((row, i) => (
                    <tr key={i} className="border-b border-linea/60">
                      {row.map((cell, j) =>
                        j === 0 ? (
                          <th key={j} scope="row" className="px-2 py-3 text-left font-medium">
                            {cell}
                          </th>
                        ) : (
                          <td key={j} className="px-2 py-3 font-light">
                            {cell}
                          </td>
                        ),
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-xs font-light text-marea-suave">Medidas en centímetros. Si estás entre dos talles, escribinos.</p>
          </div>
        </dialog>
      )}
    </div>
  );
}
