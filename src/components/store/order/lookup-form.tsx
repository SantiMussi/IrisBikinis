"use client";

import { useActionState } from "react";
import type { ActionResult } from "@/lib/action-result";

export function LookupForm({ action }: { action: (prev: ActionResult, fd: FormData) => Promise<ActionResult> }) {
  const [state, formAction, pending] = useActionState(async (prev: ActionResult, fd: FormData) => {
    try {
      return await action(prev, fd);
    } catch {
      return { error: "Se cortó la conexión. Probá de nuevo." };
    }
  }, {});

  if (state.ok) {
    return (
      <p role="status" className="ib-pop rounded-2xl bg-laguna-clara/60 px-5 py-4 text-sm leading-relaxed">
        Si hay pedidos con <strong className="font-medium">{state.message}</strong>, te llega un mail en un ratito con el link de cada uno. Fijate también en
        spam o promociones.
      </p>
    );
  }

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <label htmlFor="lookup-email" className="sr-only">
        Tu mail
      </label>
      <input
        id="lookup-email"
        type="email"
        name="email"
        required
        maxLength={160}
        autoComplete="email"
        placeholder="tu@mail.com"
        className="h-13 rounded-full border border-marea/30 bg-white/70 px-6 text-center outline-none focus:border-laguna-honda"
      />
      <button type="submit" disabled={pending} className="ib-btn label h-13 rounded-full bg-laguna-honda text-espuma hover:bg-marea disabled:opacity-50">
        {pending ? "Enviando…" : "Mandame el link"}
      </button>
      {state.error && (
        <p role="alert" className="text-sm text-alerta">
          {state.error}
        </p>
      )}
    </form>
  );
}
