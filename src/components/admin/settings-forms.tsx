"use client";

import { useActionState, useState } from "react";
import type { ActionResult } from "@/lib/action-result";
import { keepValues } from "@/lib/keep-values";
import type { Settings, SettingsKey } from "@/server/settings";
import { Button, Card, Checkbox, Field, FormMessage, SubmitButton, inputClass, textareaClass } from "./ui";

type SaveAction = (key: SettingsKey, prev: ActionResult, fd: FormData) => Promise<ActionResult>;

function SettingsCard({
  k,
  save,
  title,
  description,
  children,
}: {
  k: SettingsKey;
  save: SaveAction;
  title: string;
  description?: string;
  children: (fe: Record<string, string>) => React.ReactNode;
}) {
  const [state, action, pending] = useActionState(save.bind(null, k), {});
  return (
    <form onSubmit={keepValues(action)} id={k}>
      <Card title={title} description={description}>
        <div className="flex flex-col gap-5">
          {children(state.fieldErrors ?? {})}
          <div className="flex flex-wrap items-center gap-4">
            <SubmitButton pending={pending}>Guardar</SubmitButton>
            <FormMessage state={state} />
          </div>
        </div>
      </Card>
    </form>
  );
}

export function BankForm({ initial, save }: { initial: Settings<"bank">; save: SaveAction }) {
  return (
    <SettingsCard k="bank" save={save} title="Pago por transferencia" description="Esto ve la clienta al terminar la compra y le llega por mail.">
      {(fe) => (
        <div className="grid gap-5 md:grid-cols-2">
          <Field label="Titular de la cuenta" htmlFor="holder" error={fe.holder}>
            <input id="holder" name="holder" defaultValue={initial.holder} className={inputClass} />
          </Field>
          <Field label="Banco o billetera" htmlFor="bank" error={fe.bank} hint="Por ejemplo: Banco Galicia, Mercado Pago, Ualá.">
            <input id="bank" name="bank" defaultValue={initial.bank} className={inputClass} />
          </Field>
          <Field label="CBU / CVU" htmlFor="cbu" error={fe.cbu} hint="22 números.">
            <input id="cbu" name="cbu" inputMode="numeric" defaultValue={initial.cbu} className={inputClass} />
          </Field>
          <Field label="Alias" htmlFor="alias" error={fe.alias}>
            <input id="alias" name="alias" defaultValue={initial.alias} className={inputClass} />
          </Field>
          <Field label="CUIT / CUIL" htmlFor="cuit" error={fe.cuit}>
            <input id="cuit" name="cuit" defaultValue={initial.cuit} className={inputClass} />
          </Field>
          <Field label="WhatsApp para el comprobante" htmlFor="proofWhatsapp" error={fe.proofWhatsapp} hint="Con código de país y área, ej: 5491123456789. Si lo dejás vacío se usa el de contacto.">
            <input id="proofWhatsapp" name="proofWhatsapp" inputMode="tel" defaultValue={initial.proofWhatsapp} className={inputClass} />
          </Field>
          <Field label="Indicaciones extra (opcional)" htmlFor="extraInstructions" error={fe.extraInstructions} className="md:col-span-2">
            <textarea id="extraInstructions" name="extraInstructions" defaultValue={initial.extraInstructions} maxLength={600} className={`${textareaClass} min-h-20`} placeholder="Ej: en el concepto poné el número de pedido." />
          </Field>
        </div>
      )}
    </SettingsCard>
  );
}

export function ContactForm({ initial, save }: { initial: Settings<"contact">; save: SaveAction }) {
  return (
    <SettingsCard k="contact" save={save} title="Contacto" description="Aparece en la página de contacto y en los mails. El mail también recibe el aviso de cada pedido nuevo.">
      {(fe) => (
        <div className="grid gap-5 md:grid-cols-2">
          <Field label="WhatsApp" htmlFor="whatsapp" error={fe.whatsapp} hint="Con código de país y área, ej: 5491123456789.">
            <input id="whatsapp" name="whatsapp" inputMode="tel" defaultValue={initial.whatsapp} className={inputClass} />
          </Field>
          <Field label="Mail" htmlFor="email" error={fe.email}>
            <input id="email" name="email" type="email" defaultValue={initial.email} className={inputClass} />
          </Field>
          <Field label="Instagram" htmlFor="instagram" error={fe.instagram} hint="Sin @.">
            <input id="instagram" name="instagram" defaultValue={initial.instagram} className={inputClass} />
          </Field>
          <Field label="Ubicación" htmlFor="location" error={fe.location}>
            <input id="location" name="location" defaultValue={initial.location} className={inputClass} />
          </Field>
        </div>
      )}
    </SettingsCard>
  );
}

export function ShippingForm({ initial, save }: { initial: Settings<"shipping">; save: SaveAction }) {
  const [zones, setZones] = useState(initial.zones.map((z, i) => ({ ...z, key: `${z.id}-${i}` })));
  return (
    <SettingsCard k="shipping" save={save} title="Envíos y retiro" description="Los costos se suman solos en el checkout según la zona que elija la clienta.">
      {(fe) => (
        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-4 rounded-xl bg-arena/50 p-4">
            <Checkbox name="pickupEnabled" defaultChecked={initial.pickupEnabled} label="Ofrecer retiro sin cargo" />
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Dirección de retiro" htmlFor="pickupAddress" error={fe.pickupAddress}>
                <input id="pickupAddress" name="pickupAddress" defaultValue={initial.pickupAddress} className={inputClass} />
              </Field>
              <Field label="Indicaciones (días, horarios)" htmlFor="pickupInstructions" error={fe.pickupInstructions}>
                <input id="pickupInstructions" name="pickupInstructions" defaultValue={initial.pickupInstructions} className={inputClass} />
              </Field>
            </div>
          </div>
          <div className="flex flex-col gap-4 rounded-xl bg-arena/50 p-4">
            <Checkbox name="deliveryEnabled" defaultChecked={initial.deliveryEnabled} label="Ofrecer envío a domicilio" />
            <div className="flex flex-col gap-2">
              <span className="text-sm font-medium">Zonas y costos</span>
              {zones.length > 0 && (
                <div className="grid grid-cols-[minmax(0,1fr)_8.5rem_2.75rem] gap-2 text-xs text-marea-suave sm:grid-cols-[minmax(0,1fr)_11rem_2.75rem]">
                  <span className="pl-1">Zona</span>
                  <span className="pl-1">Costo de envío</span>
                </div>
              )}
              {zones.map((z, i) => (
                <div key={z.key} className="grid grid-cols-[minmax(0,1fr)_8.5rem_2.75rem] items-center gap-2 sm:grid-cols-[minmax(0,1fr)_11rem_2.75rem]">
                  <input type="hidden" name="zoneId" value={z.id} />
                  <input name="zoneName" defaultValue={z.name} aria-label={`Zona ${i + 1}`} placeholder="Ej: CABA" className={inputClass} />
                  <div className="relative">
                    <span className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-[15px] text-marea-suave" aria-hidden="true">
                      $
                    </span>
                    <input name="zoneCost" defaultValue={z.cost || ""} inputMode="numeric" aria-label={`Costo zona ${i + 1}`} placeholder="0" className={`${inputClass} pl-8`} />
                  </div>
                  <button
                    type="button"
                    aria-label={`Quitar zona ${z.name || i + 1}`}
                    title="Quitar zona"
                    onClick={() => setZones((prev) => prev.filter((p) => p.key !== z.key))}
                    className="grid size-11 place-items-center rounded-full text-marea-suave transition hover:bg-concha/40 hover:text-alerta"
                  >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true">
                      <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />
                    </svg>
                  </button>
                </div>
              ))}
              {zones.length === 0 && <p className="text-sm text-marea-suave">No hay zonas. Agregá al menos una para ofrecer envío.</p>}
              <Button type="button" variant="secondary" size="sm" className="self-start" onClick={() => setZones((prev) => [...prev, { id: "", name: "", cost: 0, key: `new-${Date.now()}` }])}>
                + Agregar zona
              </Button>
            </div>
            <Field label="Envío gratis desde (opcional)" htmlFor="freeShippingFrom" error={fe.freeShippingFrom} hint="Dejalo vacío si no hay envío gratis.">
              <input id="freeShippingFrom" name="freeShippingFrom" inputMode="numeric" defaultValue={initial.freeShippingFrom ?? ""} className={`${inputClass} max-w-48`} />
            </Field>
          </div>
        </div>
      )}
    </SettingsCard>
  );
}

export function OrdersForm({ initial, save }: { initial: Settings<"orders">; save: SaveAction }) {
  return (
    <SettingsCard k="orders" save={save} title="Pedidos y stock">
      {(fe) => (
        <div className="grid gap-5 md:grid-cols-2">
          <Field label="Horas para pagar" htmlFor="reservationHours" error={fe.reservationHours} hint="Mientras tanto el stock queda reservado. Después el pedido vence solo.">
            <input id="reservationHours" name="reservationHours" type="number" min={1} max={240} defaultValue={initial.reservationHours} className={inputClass} />
          </Field>
          <Field label="Aviso de “quedan pocas”" htmlFor="lowStockThreshold" error={fe.lowStockThreshold} hint="Se muestra cuando quedan esta cantidad o menos.">
            <input id="lowStockThreshold" name="lowStockThreshold" type="number" min={0} max={100} defaultValue={initial.lowStockThreshold} className={inputClass} />
          </Field>
        </div>
      )}
    </SettingsCard>
  );
}

export function TextsForm({ initial, save }: { initial: Settings<"texts">; save: SaveAction }) {
  return (
    <SettingsCard k="texts" save={save} title="Textos de la tienda">
      {(fe) => (
        <div className="grid gap-5 md:grid-cols-2">
          <Field label="Título de la portada" htmlFor="heroTitle" error={fe.heroTitle} hint="La última palabra va en itálica turquesa.">
            <input id="heroTitle" name="heroTitle" defaultValue={initial.heroTitle} maxLength={120} className={inputClass} />
          </Field>
          <Field label="Bajada de la portada" htmlFor="heroSubtitle" error={fe.heroSubtitle}>
            <input id="heroSubtitle" name="heroSubtitle" defaultValue={initial.heroSubtitle} maxLength={200} className={inputClass} />
          </Field>
          <Field label="Avisos de la barra superior" htmlFor="announcement" error={fe.announcement} hint="Uno por línea, hasta 6." className="md:col-span-2">
            <textarea id="announcement" name="announcement" defaultValue={initial.announcement.join("\n")} className={`${textareaClass} min-h-24`} />
          </Field>
        </div>
      )}
    </SettingsCard>
  );
}
