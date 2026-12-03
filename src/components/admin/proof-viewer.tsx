"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type ProofItem = { id: number; name: string; mime: string; date: string };

const src = (id: number) => `/admin/comprobantes/${id}`;
const isPdf = (p: ProofItem) => p.mime === "application/pdf";

function PdfIcon({ className = "" }: { className?: string }) {
  return (
    <svg className={className} width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
      <path d="M14 3v5h5M9 13h6M9 17h4" />
    </svg>
  );
}

/** Comprobantes del pedido: miniaturas y visor en la misma página (fotos y PDF). */
export function ProofViewer({ proofs }: { proofs: ProofItem[] }) {
  const [open, setOpen] = useState<number | null>(null);
  const ref = useRef<HTMLDialogElement>(null);
  const current = open == null ? null : proofs[open];

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open != null && !d.open) d.showModal();
    else if (open == null && d.open) d.close();
  }, [open]);

  const go = useCallback((dir: 1 | -1) => setOpen((i) => (i == null ? i : (i + dir + proofs.length) % proofs.length)), [proofs.length]);

  return (
    <>
      <ul className="grid grid-cols-2 gap-3">
        {proofs.map((p, i) => (
          <li key={p.id}>
            <button
              type="button"
              onClick={() => setOpen(i)}
              className="group flex w-full flex-col overflow-hidden rounded-xl border border-linea bg-white text-left transition hover:border-laguna hover:shadow-md"
            >
              <span className="relative grid h-28 w-full place-items-center overflow-hidden bg-arena/60">
                {isPdf(p) ? (
                  <span className="flex flex-col items-center gap-1 text-laguna-honda">
                    <PdfIcon />
                    <span className="text-[11px] font-medium tracking-widest">PDF</span>
                  </span>
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element -- archivo privado, no pasa por el optimizador
                  <img src={src(p.id)} alt="" loading="lazy" className="h-full w-full object-cover transition duration-300 group-hover:scale-105" />
                )}
                <span className="absolute inset-0 grid place-items-center bg-marea/0 text-xs font-medium text-espuma opacity-0 transition group-hover:bg-marea/35 group-hover:opacity-100">
                  Ver
                </span>
              </span>
              <span className="flex flex-col px-3 py-2">
                <span className="truncate text-xs font-medium">{p.name}</span>
                <span className="text-[11px] text-marea-suave">{p.date}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>

      <dialog
        ref={ref}
        aria-label="Comprobante"
        className="ib-dialog m-auto h-[min(92dvh,56rem)] w-[min(96vw,60rem)] overflow-hidden rounded-3xl bg-espuma p-0 text-marea shadow-[0_30px_80px_-20px_rgba(28,61,99,0.5)] backdrop:bg-marea/60 backdrop:backdrop-blur-[3px]"
        onClose={() => setOpen(null)}
        onClick={(e) => {
          if (e.target === e.currentTarget) setOpen(null);
        }}
        onKeyDown={(e) => {
          if (proofs.length < 2) return;
          if (e.key === "ArrowRight") go(1);
          if (e.key === "ArrowLeft") go(-1);
        }}
      >
        {current && (
          <div className="flex h-full flex-col">
            <div className="flex items-center gap-3 border-b border-linea px-5 py-3">
              <div className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-sm font-medium">{current.name}</span>
                <span className="text-xs text-marea-suave">
                  {current.date}
                  {proofs.length > 1 && ` · ${open! + 1} de ${proofs.length}`}
                </span>
              </div>
              <a href={src(current.id)} target="_blank" rel="noopener" className="hidden rounded-full px-3 py-2 text-xs font-medium hover:bg-arena sm:inline">
                Abrir en otra pestaña
              </a>
              <a
                href={src(current.id)}
                download={current.name}
                aria-label="Descargar"
                title="Descargar"
                className="grid size-9 place-items-center rounded-full hover:bg-arena"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M12 4v11m0 0l-4-4m4 4l4-4M5 19h14" />
                </svg>
              </a>
              <button type="button" onClick={() => setOpen(null)} aria-label="Cerrar" className="grid size-9 place-items-center rounded-full hover:bg-arena">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true">
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
            </div>

            <div className="relative min-h-0 flex-1 bg-arena/50">
              {isPdf(current) ? (
                <>
                  <iframe key={current.id} src={src(current.id)} title={current.name} className="absolute inset-0 h-full w-full" />
                  <a
                    href={src(current.id)}
                    target="_blank"
                    rel="noopener"
                    className="absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full bg-marea px-4 py-2 text-xs font-medium text-espuma shadow-lg sm:hidden"
                  >
                    ¿No se ve? Abrir el PDF
                  </a>
                </>
              ) : (
                <div className="absolute inset-0 grid place-items-center overflow-auto p-4">
                  {/* eslint-disable-next-line @next/next/no-img-element -- archivo privado */}
                  <img key={current.id} src={src(current.id)} alt={`Comprobante ${current.name}`} className="max-h-full max-w-full rounded-lg object-contain shadow-md" />
                </div>
              )}

              {proofs.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => go(-1)}
                    aria-label="Anterior"
                    className="absolute top-1/2 left-3 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-espuma/90 shadow-md transition hover:bg-espuma"
                  >
                    ‹
                  </button>
                  <button
                    type="button"
                    onClick={() => go(1)}
                    aria-label="Siguiente"
                    className="absolute top-1/2 right-3 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-espuma/90 shadow-md transition hover:bg-espuma"
                  >
                    ›
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}
