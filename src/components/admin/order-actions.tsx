"use client";

import { useActionState } from "react";
import type { ActionResult } from "@/lib/action-result";
import type { OrderStatus } from "@/server/db/enums";
import { FormMessage, SubmitButton, inputClass, textareaClass } from "./ui";

type Act = (prev: ActionResult, fd: FormData) => Promise<ActionResult>;

function ActionForm({ action, children, confirm }: { action: Act; children: React.ReactNode; confirm?: string }) {
  const [state, formAction] = useActionState(action, {});
  return (
    <form
      action={formAction}
      onSubmit={(e) => {
        if (confirm && !window.confirm(confirm)) e.preventDefault();
      }}
      className="flex flex-col gap-3"
    >
      {children}
      <FormMessage state={state} />
    </form>
  );
}

export function OrderActions({
  status,
  hasProofs,
  tracking,
  actions,
}: {
  status: OrderStatus;
  hasProofs: boolean;
  tracking: { number: string; url: string };
  actions: { paid: Act; cancel: Act; ship: Act; deliver: Act };
}) {
  return (
    <div className="flex flex-col gap-6">
      {(status === "PENDING_PAYMENT" || status === "EXPIRED") && (
        <ActionForm action={actions.paid} confirm="¿Confirmás que recibiste la transferencia? Le llega un mail a la clienta.">
          <p className="text-sm text-marea-suave">
            {status === "EXPIRED"
              ? "Venció, pero si te pagó igual podés confirmarlo (si todavía hay stock)."
              : hasProofs
                ? "Subió comprobante. Revisá que la plata esté en la cuenta."
                : "Cuando veas la transferencia en tu cuenta, confirmalo acá."}
          </p>
          <SubmitButton pendingText="Guardando…">Marcar como pagado</SubmitButton>
        </ActionForm>
      )}

      {(status === "PAID" || status === "SHIPPED") && (
        <ActionForm action={actions.ship}>
          <span className="text-sm font-medium">{status === "SHIPPED" ? "Seguimiento" : "Despachar"}</span>
          <input name="trackingNumber" defaultValue={tracking.number} placeholder="Número de seguimiento (opcional)" className={inputClass} />
          <input name="trackingUrl" defaultValue={tracking.url} placeholder="Link de seguimiento (opcional)" className={inputClass} />
          <SubmitButton pendingText="Guardando…">{status === "SHIPPED" ? "Actualizar seguimiento" : "Marcar como enviado"}</SubmitButton>
        </ActionForm>
      )}

      {(status === "PAID" || status === "SHIPPED") && (
        <ActionForm action={actions.deliver}>
          <SubmitButton pendingText="Guardando…">Marcar como entregado</SubmitButton>
        </ActionForm>
      )}

      {(status === "PENDING_PAYMENT" || status === "PAID" || status === "EXPIRED") && (
        <details className="rounded-xl border border-linea p-4">
          <summary className="cursor-pointer text-sm text-alerta">Cancelar pedido</summary>
          <div className="mt-3">
            <ActionForm action={actions.cancel} confirm="¿Cancelar el pedido? El stock vuelve a estar disponible.">
              <textarea name="note" placeholder="Motivo (opcional, queda en el historial)" className={`${textareaClass} min-h-16`} />
              <SubmitButton pendingText="Cancelando…">Cancelar pedido</SubmitButton>
            </ActionForm>
          </div>
        </details>
      )}
    </div>
  );
}

export function NotesForm({ action, initial }: { action: Act; initial: string }) {
  return (
    <ActionForm action={action}>
      <textarea name="internalNotes" defaultValue={initial} placeholder="Solo las ves vos." className={`${textareaClass} min-h-24`} />
      <SubmitButton pendingText="Guardando…">Guardar notas</SubmitButton>
    </ActionForm>
  );
}
