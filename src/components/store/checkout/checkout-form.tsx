"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState, useSyncExternalStore } from "react";
import type { CheckoutResult } from "@/app/(store)/checkout/actions";
import { keepValues } from "@/lib/keep-values";
import { formatARS } from "@/lib/money";
import { quoteShipping, type ShippingSettings } from "@/lib/orders";
import { PROVINCES } from "@/lib/schemas/checkout";
import type { ProductKind } from "@/server/db/enums";
import { ProductPlaceholder } from "../art";
import { cart, useCart } from "../cart/cart-store";

const input =
  "h-12 w-full rounded-xl border border-linea bg-white/70 px-4 text-[15px] transition outline-none focus:border-laguna-honda focus:ring-2 focus:ring-laguna/25 aria-[invalid=true]:border-alerta";

function Field({ label, name, error, className = "", children }: { label: string; name: string; error?: string; className?: string; children: React.ReactNode }) {
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label htmlFor={name} className="text-sm">
        {label}
      </label>
      {children}
      {error && (
        <span id={`${name}-error`} className="text-sm text-alerta">
          {error}
        </span>
      )}
    </div>
  );
}

const noop = () => () => {};

export function CheckoutForm({
  shipping,
  action,
}: {
  shipping: ShippingSettings & { pickupAddress: string; pickupInstructions: string };
  action: (prev: CheckoutResult, fd: FormData) => Promise<CheckoutResult>;
}) {
  const router = useRouter();
  const { lines, subtotal } = useCart();
  // El carrito vive en el navegador: hasta hidratar no hay nada que mostrar.
  const hydrated = useSyncExternalStore(noop, () => true, () => false);
  const [method, setMethod] = useState<"DELIVERY" | "PICKUP">(shipping.deliveryEnabled ? "DELIVERY" : "PICKUP");
  const [zone, setZone] = useState("");
  const [state, formAction, pending] = useActionState(action, {});
  const fe = state.fieldErrors ?? {};

  useEffect(() => {
    if (state.ok && state.url) {
      cart.clear();
      router.replace(state.url);
    }
  }, [state, router]);

  useEffect(() => {
    if (state.error && !state.ok) document.getElementById("checkout-error")?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [state]);

  const quote = quoteShipping(method, zone, subtotal, shipping);
  const shippingCost = quote.ok ? quote.cost : null;
  const err = (k: string) => fe[k];
  const aria = (k: string) => (fe[k] ? { "aria-invalid": true, "aria-describedby": `${k}-error` } : {});

  if (!hydrated) return <div className="ib-skeleton h-[70vh] rounded-2xl" aria-busy="true" />;

  if (!lines.length && !state.ok) {
    return (
      <div className="flex flex-col items-center gap-5 py-20 text-center">
        <p className="font-display text-3xl">Tu carrito está vacío</p>
        <Link href="/productos" className="ib-btn label rounded-full bg-laguna-honda px-7 py-4 text-espuma hover:bg-marea">
          Ver la colección
        </Link>
      </div>
    );
  }

  const payload = JSON.stringify(lines.map((l) => ({ productId: l.productId, variantIds: l.parts.map((p) => p.variantId), quantity: l.quantity })));

  return (
    <form onSubmit={keepValues(formAction)} className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-16" noValidate>
      <input type="hidden" name="lines" value={payload} />
      <input type="hidden" name="shippingMethod" value={method} />

      <div className="flex flex-col gap-10">
        {state.error && (
          <p id="checkout-error" role="alert" className="rounded-2xl bg-concha/40 px-5 py-4 text-sm">
            {state.error}
          </p>
        )}

        <section className="flex flex-col gap-5">
          <h2 className="font-display text-2xl">Tus datos</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Nombre y apellido" name="customerName" error={err("customerName")} className="sm:col-span-2">
              <input id="customerName" name="customerName" autoComplete="name" required className={input} {...aria("customerName")} />
            </Field>
            <Field label="Mail" name="email" error={err("email")}>
              <input id="email" name="email" type="email" autoComplete="email" required className={input} {...aria("email")} />
            </Field>
            <Field label="Teléfono" name="phone" error={err("phone")}>
              <input id="phone" name="phone" type="tel" autoComplete="tel" placeholder="11 2345 6789" required className={input} {...aria("phone")} />
            </Field>
            <Field label="DNI (opcional, para el envío)" name="dni" error={err("dni")}>
              <input id="dni" name="dni" inputMode="numeric" className={input} {...aria("dni")} />
            </Field>
          </div>
        </section>

        <section className="flex flex-col gap-5">
          <h2 className="font-display text-2xl">¿Cómo lo recibís?</h2>
          <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Forma de entrega">
            {shipping.deliveryEnabled && (
              <button
                type="button"
                role="radio"
                aria-checked={method === "DELIVERY"}
                onClick={() => setMethod("DELIVERY")}
                className={`flex flex-col gap-1 rounded-2xl border p-5 text-left transition ${method === "DELIVERY" ? "border-marea bg-white" : "border-linea hover:border-marea"}`}
              >
                <span className="font-medium">Envío a domicilio</span>
                <span className="text-sm font-light text-marea-suave">A todo el país</span>
              </button>
            )}
            {shipping.pickupEnabled && (
              <button
                type="button"
                role="radio"
                aria-checked={method === "PICKUP"}
                onClick={() => setMethod("PICKUP")}
                className={`flex flex-col gap-1 rounded-2xl border p-5 text-left transition ${method === "PICKUP" ? "border-marea bg-white" : "border-linea hover:border-marea"}`}
              >
                <span className="font-medium">Retiro sin cargo</span>
                <span className="text-sm font-light text-marea-suave">{shipping.pickupAddress}</span>
              </button>
            )}
          </div>
          {err("shippingMethod") && <span className="text-sm text-alerta">{err("shippingMethod")}</span>}

          {method === "PICKUP" && shipping.pickupInstructions && <p className="text-sm font-light text-marea-suave">{shipping.pickupInstructions}</p>}

          {method === "DELIVERY" && (
            <div className="grid gap-4 [animation:ib-up_.5s_var(--ease-ola)] sm:grid-cols-6">
              <Field label="Zona" name="shippingZone" error={err("shippingZone")} className="sm:col-span-6">
                <select id="shippingZone" name="shippingZone" value={zone} onChange={(e) => setZone(e.target.value)} className={input} {...aria("shippingZone")}>
                  <option value="">Elegí tu zona</option>
                  {shipping.zones.map((z) => (
                    <option key={z.id} value={z.id}>
                      {z.name} · {z.cost ? formatARS(z.cost) : "sin cargo"}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Calle" name="street" error={err("street")} className="sm:col-span-4">
                <input id="street" name="street" autoComplete="address-line1" className={input} {...aria("street")} />
              </Field>
              <Field label="Altura" name="streetNumber" error={err("streetNumber")} className="sm:col-span-2">
                <input id="streetNumber" name="streetNumber" className={input} {...aria("streetNumber")} />
              </Field>
              <Field label="Piso / depto (opcional)" name="apartment" error={err("apartment")} className="sm:col-span-2">
                <input id="apartment" name="apartment" autoComplete="address-line2" className={input} />
              </Field>
              <Field label="Localidad" name="city" error={err("city")} className="sm:col-span-4">
                <input id="city" name="city" autoComplete="address-level2" className={input} {...aria("city")} />
              </Field>
              <Field label="Provincia" name="province" error={err("province")} className="sm:col-span-4">
                <select id="province" name="province" defaultValue="" autoComplete="address-level1" className={input} {...aria("province")}>
                  <option value="">Elegí</option>
                  {PROVINCES.map((p) => (
                    <option key={p}>{p}</option>
                  ))}
                </select>
              </Field>
              <Field label="Código postal" name="zip" error={err("zip")} className="sm:col-span-2">
                <input id="zip" name="zip" autoComplete="postal-code" className={input} {...aria("zip")} />
              </Field>
            </div>
          )}
        </section>

        <section className="flex flex-col gap-3">
          <Field label="¿Algo que tengamos que saber? (opcional)" name="notes" error={err("notes")}>
            <textarea id="notes" name="notes" maxLength={500} className={`${input} h-24 py-3`} />
          </Field>
        </section>
      </div>

      <aside className="flex flex-col gap-5 self-start rounded-3xl bg-arena p-6 lg:sticky lg:top-28">
        <h2 className="font-display text-2xl">Tu pedido</h2>
        <ul className="flex flex-col gap-4">
          {lines.map((l, i) => (
            <li key={l.key} className={`flex gap-3 ${state.badLines?.includes(i) ? "rounded-xl ring-1 ring-alerta ring-offset-4 ring-offset-arena" : ""}`}>
              <div className="relative h-20 w-16 shrink-0 overflow-hidden rounded-[2px] bg-espuma">
                {l.image ? <Image src={`/media/${l.image}`} alt="" fill sizes="64px" className="object-cover" /> : <ProductPlaceholder kind={l.kind as ProductKind} seed={l.productId} />}
                <span className="absolute -top-0 -right-0 grid size-5 place-items-center rounded-bl-lg bg-marea text-[10px] text-espuma">{l.quantity}</span>
              </div>
              <div className="flex min-w-0 flex-1 flex-col text-sm">
                <span className="font-medium">{l.name}</span>
                {l.parts.map((p) => (
                  <span key={p.variantId} className="font-light text-marea-suave">
                    {p.label}
                  </span>
                ))}
                {state.badLines?.includes(i) && (
                  <button type="button" onClick={() => cart.remove(l.key)} className="mt-1 self-start text-alerta underline">
                    Quitar del carrito
                  </button>
                )}
              </div>
              <span className="text-sm tabular-nums">{formatARS(l.unitPrice * l.quantity)}</span>
            </li>
          ))}
        </ul>
        <div className="flex flex-col gap-2 border-t border-linea pt-4 text-sm">
          <div className="flex justify-between">
            <span>Subtotal</span>
            <span className="tabular-nums">{formatARS(subtotal)}</span>
          </div>
          <div className="flex justify-between">
            <span>Envío</span>
            <span className="tabular-nums">{shippingCost == null ? "Elegí la zona" : shippingCost ? formatARS(shippingCost) : "Sin cargo"}</span>
          </div>
          <div className="mt-2 flex justify-between text-lg">
            <span>Total</span>
            <span className="tabular-nums">{formatARS(subtotal + (shippingCost ?? 0))}</span>
          </div>
        </div>
        <div className="flex flex-col gap-1 rounded-2xl bg-espuma/70 p-4 text-sm">
          <span className="font-medium">Pagás por transferencia</span>
          <span className="font-light text-marea-suave">Al confirmar te mostramos los datos y te reservamos el stock mientras pagás.</span>
        </div>
        <button
          type="submit"
          disabled={pending}
          className="ib-btn ib-shine label flex h-14 items-center justify-center gap-3 rounded-full bg-laguna-honda text-espuma hover:bg-marea disabled:opacity-70"
        >
          {pending ? "Confirmando…" : "Confirmar pedido"}
        </button>
        <p className="text-center text-xs font-light text-marea-suave">Los precios y el stock se confirman al crear el pedido.</p>
      </aside>
    </form>
  );
}
