"use client";

import { useActionState, useRef } from "react";
import type { ActionResult } from "@/lib/action-result";
import type { OrderStatus } from "@/server/db/enums";
import { useConfirm, type ConfirmOptions } from "./confirm-dialog";
import { FormMessage, SubmitButton, inputClass, textareaClass } from "./ui";

type Act = (prev: ActionResult, fd: FormData) => Promise<ActionResult>;

function ActionForm({ action, children, confirm }: { action: Act; children: React.ReactNode; confirm?: ConfirmOptions }) {
  const [state, formAction] = useActionState(action, {});
  const [ask, dialog] = useConfirm();
  const confirmed = useRef(false);
  return (
    <form
      action={formAction}
      onSubmit={async (e) => {
        if (!confirm || confirmed.current) {
          confirmed.current = false;
          return;
        }
        e.preventDefault();
        const form = e.currentTarget;
        const submitter = (e.nativeEvent as SubmitEvent).submitter;
        if (await ask(confirm)) {
          confirmed.current = true;
          form.requestSubmit(submitter instanceof HTMLButtonElement ? submitter : undefined);
        }
      }}
      className="flex flex-col gap-3"
    >
      {children}
      <FormMessage state={state} />
      {dialog}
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
  actions: { paid: Act; cancel: Act; ship: Act; deliver: Act; remove: Act };
}) {
  return (
    <div className="flex flex-col gap-6">
      {(status === "PENDING_PAYMENT" || status === "EXPIRED") && (
        <ActionForm action={actions.paid}           confirm={{
            title: "¿Te llegó la transferencia?",
            message: "Se marca como pagado y le llega un mail a la clienta avisándole.",
            confirmLabel: "Sí, está pagado",
            tone: "primary",
          }}
        >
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
            <ActionForm action={actions.cancel} 
              confirm={{
                title: "¿Cancelar este pedido?",
                message: "El stock vuelve a quedar disponible para la venta. No se puede deshacer.",
                confirmLabel: "Sí, cancelar",
                cancelLabel: "No, dejarlo",
              }}
            >
              <textarea name="note" placeholder="Motivo (opcional, queda en el historial)" className={`${textareaClass} min-h-16`} />
              <SubmitButton pendingText="Cancelando…">Cancelar pedido</SubmitButton>
            </ActionForm>
          </div>
        </details>
      )}
      {/* Para pedidos de prueba: lo borra del todo. */}
      <details className="rounded-xl border border-linea p-4">
        <summary className="cursor-pointer text-sm text-alerta">Eliminar pedido</summary>
        <div className="mt-3">
          <ActionForm
            action={actions.remove}
            confirm={{
              title: "¿Eliminar este pedido?",
              message: "Se borra del todo, con su historial y sus comprobantes. No se puede deshacer.",
              confirmLabel: "Sí, eliminar",
              cancelLabel: "No, dejarlo",
            }}
          >
            <p className="text-sm text-marea-suave">Pensado para pedidos de prueba. Para uno real que no va, mejor cancelalo así queda el registro.</p>
            {(status === "PAID" || status === "SHIPPED" || status === "DELIVERED") && (
              <label className="flex items-start gap-2 text-sm">
                <input type="checkbox" name="restock" defaultChecked className="mt-1" />
                <span>Devolver el stock (las prendas no salieron, era una prueba)</span>
              </label>
            )}
            <SubmitButton pendingText="Eliminando…">Eliminar pedido</SubmitButton>
          </ActionForm>
        </div>
      </details>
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
