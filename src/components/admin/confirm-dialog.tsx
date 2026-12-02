"use client";

import { useCallback, useId, useLayoutEffect, useRef, useState } from "react";

export type ConfirmOptions = {
  title: string;
  message?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  /** "danger" para borrar o cancelar algo; "primary" para confirmar una acción normal. */
  tone?: "danger" | "primary";
};

/**
 * Reemplazo lindo de window.confirm: `const [confirm, dialog] = useConfirm()`,
 * renderizá `{dialog}` y usá `if (await confirm({...}))`.
 */
export function useConfirm() {
  const [options, setOptions] = useState<ConfirmOptions | null>(null);
  const resolver = useRef<((ok: boolean) => void) | null>(null);

  const confirm = useCallback(
    (o: ConfirmOptions) =>
      new Promise<boolean>((resolve) => {
        resolver.current?.(false);
        resolver.current = resolve;
        setOptions(o);
      }),
    [],
  );

  const close = useCallback((ok: boolean) => {
    resolver.current?.(ok);
    resolver.current = null;
    setOptions(null);
  }, []);

  return [confirm, <ConfirmDialog key="ib-confirm" options={options} onClose={close} />] as const;
}

function ConfirmDialog({ options, onClose }: { options: ConfirmOptions | null; onClose: (ok: boolean) => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const id = useId();

  useLayoutEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (options && !d.open) {
      d.showModal();
      cancelRef.current?.focus();
    } else if (!options && d.open) {
      d.close();
    }
  }, [options]);

  const danger = (options?.tone ?? "danger") === "danger";

  return (
    <dialog
      ref={ref}
      aria-labelledby={`${id}-t`}
      aria-describedby={options?.message ? `${id}-m` : undefined}
      className="ib-dialog m-auto w-[min(92vw,27rem)] overflow-hidden rounded-3xl bg-espuma p-0 text-marea shadow-[0_30px_80px_-20px_rgba(28,61,99,0.45)] backdrop:bg-marea/45 backdrop:backdrop-blur-[3px]"
      onCancel={(e) => {
        e.preventDefault();
        onClose(false);
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose(false);
      }}
    >
      {options && (
        <div className="relative px-7 pt-8 pb-6">
          <svg className="pointer-events-none absolute inset-x-0 top-0 h-3 w-full text-laguna-clara" viewBox="0 0 400 12" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0 0h400v6c-25 0-25 6-50 6s-25-6-50-6-25 6-50 6-25-6-50-6-25 6-50 6-25-6-50-6-25 6-50 6S25 6 0 6z" fill="currentColor" />
          </svg>
          <div className="flex items-start gap-4">
            <span
              className={`ib-dialog-icon grid size-12 shrink-0 place-items-center rounded-full ${danger ? "bg-concha/40 text-alerta" : "bg-laguna-clara text-laguna-honda"}`}
              aria-hidden="true"
            >
              {danger ? (
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6" />
                </svg>
              ) : (
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 12.5l4.5 4.5L19 7.5" />
                </svg>
              )}
            </span>
            <div className="flex min-w-0 flex-col gap-1.5 pt-1">
              <h2 id={`${id}-t`} className="font-display text-2xl leading-tight">
                {options.title}
              </h2>
              {options.message && (
                <p id={`${id}-m`} className="text-sm leading-relaxed text-marea-suave">
                  {options.message}
                </p>
              )}
            </div>
          </div>
          <div className="mt-7 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              ref={cancelRef}
              type="button"
              onClick={() => onClose(false)}
              className="h-11 rounded-full px-6 text-sm font-medium text-marea transition hover:bg-arena"
            >
              {options.cancelLabel ?? "Volver"}
            </button>
            <button
              type="button"
              onClick={() => onClose(true)}
              className={`h-11 rounded-full px-6 text-sm font-medium text-espuma transition ${danger ? "bg-alerta hover:bg-[#7d3f29]" : "bg-laguna-honda hover:bg-marea"}`}
            >
              {options.confirmLabel ?? "Confirmar"}
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
}
