"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { formatARS } from "@/lib/money";
import type { ProductKind } from "@/server/db/enums";
import { ProductPlaceholder } from "../art";
import { cart, useCart } from "./cart-store";

export function CartButton() {
  const { count } = useCart();
  return (
    <button
      type="button"
      onClick={() => cart.open()}
      data-cart-button
      aria-label={count ? `Abrir carrito, ${count} ${count === 1 ? "producto" : "productos"}` : "Abrir carrito"}
      className="relative grid size-11 place-items-center rounded-full transition hover:bg-arena"
    >
      <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" aria-hidden="true">
        <path d="M5 8h14l-1 12H6L5 8z" />
        <path d="M9 8V6a3 3 0 0 1 6 0v2" />
      </svg>
      {count > 0 && (
        <span key={count} className="ib-pop absolute top-1 right-0.5 grid size-[18px] place-items-center rounded-full bg-laguna-honda text-[10px] text-espuma">
          {count}
        </span>
      )}
    </button>
  );
}

export function CartDrawer() {
  const { lines, open, subtotal, lastAddedKey } = useCart();
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") cart.close();
      if (e.key !== "Tab" || !panelRef.current) return;
      // Mantener el foco dentro del carrito mientras está abierto.
      const focusables = panelRef.current.querySelectorAll<HTMLElement>("a[href], button:not([disabled]), input");
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last?.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      previous?.focus?.();
    };
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50">
      <button
        type="button"
        aria-label="Cerrar carrito"
        tabIndex={-1}
        onClick={() => cart.close()}
        className="absolute inset-0 cursor-default bg-marea/35 backdrop-blur-[2px] [animation:ib-fade_.3s_ease]"
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="cart-title"
        className="absolute top-0 right-0 flex h-dvh w-full max-w-md flex-col bg-espuma shadow-[-20px_0_40px_rgba(28,61,99,0.12)] [animation:ib-slide-in_.45s_var(--ease-ola)]"
      >
        <div className="flex h-16 items-center justify-between border-b border-linea pr-3 pl-6">
          <h2 id="cart-title" className="font-display text-2xl">
            Tu carrito
          </h2>
          <button ref={closeRef} type="button" onClick={() => cart.close()} aria-label="Cerrar" className="grid size-11 place-items-center rounded-full text-2xl hover:bg-arena">
            ×
          </button>
        </div>

        {lines.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-5 px-8 text-center">
            <p className="font-display text-2xl">Tu carrito está vacío</p>
            <p className="text-sm font-light text-marea-suave">Elegí tu top y tu bombacha, cada una en su talle.</p>
            <Link href="/productos" onClick={() => cart.close()} className="ib-btn label rounded-full bg-laguna-honda px-7 py-4 text-espuma">
              Ver la colección
            </Link>
          </div>
        ) : (
          <>
            <ul className="flex flex-1 flex-col gap-5 overflow-y-auto px-6 py-5">
              {lines.map((line) => (
                <li key={line.key} className={`flex gap-4 ${line.key === lastAddedKey ? "[animation:ib-up_.55s_var(--ease-ola)_.15s_both]" : ""}`}>
                  <Link href={`/productos/${line.slug}`} onClick={() => cart.close()} className="relative h-[110px] w-[88px] shrink-0 overflow-hidden bg-arena">
                    {line.image ? (
                      <Image src={`/media/${line.image}`} alt="" fill sizes="88px" className="object-cover" />
                    ) : (
                      <ProductPlaceholder kind={line.kind as ProductKind} seed={line.productId} />
                    )}
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <div className="flex items-start justify-between gap-2">
                      <Link href={`/productos/${line.slug}`} onClick={() => cart.close()} className="font-display text-lg leading-tight">
                        {line.name}
                      </Link>
                      <button type="button" onClick={() => cart.remove(line.key)} aria-label={`Quitar ${line.name}`} className="-mt-1 -mr-2 grid size-9 shrink-0 place-items-center rounded-full text-marea-suave hover:bg-arena">
                        ×
                      </button>
                    </div>
                    {line.parts.map((p) => (
                      <span key={p.variantId} className="text-sm font-light text-marea-suave">
                        {p.label}
                      </span>
                    ))}
                    <div className="mt-auto flex items-center justify-between pt-2">
                      <div className="flex items-center rounded-full border border-linea">
                        <button type="button" aria-label="Uno menos" onClick={() => cart.setQuantity(line.key, line.quantity - 1)} className="grid size-9 place-items-center rounded-full hover:bg-arena">
                          −
                        </button>
                        <span className="w-6 text-center text-sm tabular-nums" aria-live="polite">
                          {line.quantity}
                        </span>
                        <button
                          type="button"
                          aria-label="Uno más"
                          disabled={line.quantity >= Math.min(line.maxQuantity, 10)}
                          onClick={() => cart.setQuantity(line.key, line.quantity + 1)}
                          className="grid size-9 place-items-center rounded-full hover:bg-arena disabled:opacity-30"
                        >
                          +
                        </button>
                      </div>
                      <span className="text-sm tabular-nums">{formatARS(line.unitPrice * line.quantity)}</span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <div className="flex flex-col gap-3 border-t border-linea px-6 py-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
              <div className="flex justify-between text-base">
                <span>Subtotal</span>
                <span className="tabular-nums">{formatARS(subtotal)}</span>
              </div>
              <p className="text-xs font-light text-marea-suave">El envío se calcula en el checkout. Pagás por transferencia.</p>
              <Link
                href="/checkout"
                onClick={() => cart.close()}
                className="ib-btn ib-shine label flex h-14 items-center justify-center rounded-full bg-laguna-honda text-espuma hover:bg-marea"
              >
                Finalizar compra
              </Link>
              <button type="button" onClick={() => cart.close()} className="text-sm underline underline-offset-4">
                Seguir comprando
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
