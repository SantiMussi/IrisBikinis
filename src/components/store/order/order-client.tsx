"use client";

import { useActionState, useRef, useState } from "react";
import type { ActionResult } from "@/lib/action-result";
import { prepareImage } from "@/lib/client-image";

export function CopyButton({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          setTimeout(() => setCopied(false), 1800);
        } catch {
          /* sin permiso de portapapeles: el dato igual está a la vista */
        }
      }}
      aria-label={`Copiar ${label}`}
      className={`shrink-0 rounded-full border px-3 py-1.5 text-xs transition ${copied ? "ib-pop border-laguna-honda bg-laguna-honda text-espuma" : "border-linea hover:border-marea"}`}
    >
      {copied ? "Copiado ✓" : "Copiar"}
    </button>
  );
}

export function ProofUpload({ action }: { action: (prev: ActionResult, fd: FormData) => Promise<ActionResult> }) {
  const [name, setName] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const [state, formAction, pending] = useActionState(async (prev: ActionResult, fd: FormData) => {
    const file = fd.get("proof");
    // Las fotos del celular se achican antes de subir; los PDF van tal cual.
    if (file instanceof File && file.type.startsWith("image/")) {
      try {
        fd.set("proof", await prepareImage(file));
      } catch {
        /* si no se puede leer, el servidor decide */
      }
    }
    try {
      return await action(prev, fd);
    } catch {
      return { error: "Se cortó la conexión. Probá de nuevo o mandalo por WhatsApp." };
    }
  }, {});

  if (state.ok) {
    return (
      <p role="status" className="ib-pop rounded-2xl bg-laguna-clara/60 px-5 py-4 text-sm">
        {state.message}
      </p>
    );
  }

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <label className="flex cursor-pointer flex-col items-center gap-2 rounded-2xl border border-dashed border-laguna/60 bg-espuma/60 px-5 py-6 text-center text-sm transition hover:bg-espuma">
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="text-laguna-honda">
          <path d="M12 16V4M7 9l5-5 5 5M5 20h14" />
        </svg>
        <span>{name || "Elegí la captura o el PDF del comprobante"}</span>
        <input ref={input} type="file" name="proof" accept="image/*,application/pdf" required className="sr-only" onChange={(e) => setName(e.target.files?.[0]?.name ?? "")} />
      </label>
      {/* Nunca queda trabado: sin archivo elegido, el botón abre para elegirlo. */}
      <button
        type={name ? "submit" : "button"}
        onClick={name ? undefined : () => input.current?.click()}
        disabled={pending}
        className="ib-btn label h-13 rounded-full bg-laguna-honda text-espuma hover:bg-marea disabled:opacity-50"
      >
        {pending ? "Subiendo…" : name ? "Enviar comprobante" : "Elegir comprobante"}
      </button>
      {state.error && (
        <p role="alert" className="text-sm text-alerta">
          {state.error}
        </p>
      )}
    </form>
  );
}
