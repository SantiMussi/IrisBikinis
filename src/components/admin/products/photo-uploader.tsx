"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import type { ActionResult } from "@/lib/action-result";
import { ImagePrepError, prepareImage } from "@/lib/client-image";
import { inputClass } from "../ui";

type ColorValue = { id: number; label: string };
type Status = { kind: "idle" } | { kind: "working"; done: number; total: number } | { kind: "done"; ok: number; errors: string[] };

const NETWORK_ERROR = "no llegó al servidor (se cortó la conexión o es demasiado pesada). Probá de nuevo.";

/**
 * Sube las fotos de a una, achicadas en el navegador: así ninguna petición pasa los límites
 * del servidor y, si una falla, las demás se suben igual.
 */
export function PhotoUploader({
  colorValues,
  uploadAction,
}: {
  colorValues: ColorValue[];
  uploadAction: (prev: ActionResult, formData: FormData) => Promise<ActionResult>;
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<{ file: File; preview: string }[]>([]);
  const [color, setColor] = useState("");
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [dragging, setDragging] = useState(false);
  const working = status.kind === "working";

  function pick(list: FileList | null) {
    const next = Array.from(list ?? []).filter((f) => f.type.startsWith("image/") || /\.(heic|heif)$/i.test(f.name));
    for (const f of files) URL.revokeObjectURL(f.preview);
    setFiles(next.slice(0, 20).map((file) => ({ file, preview: URL.createObjectURL(file) })));
    setStatus({ kind: "idle" });
  }

  async function upload() {
    if (!files.length || working) return;
    const errors: string[] = [];
    let ok = 0;
    setStatus({ kind: "working", done: 0, total: files.length });
    for (const [i, { file }] of files.entries()) {
      try {
        const prepared = await prepareImage(file);
        const fd = new FormData();
        fd.append("images", prepared);
        if (color) fd.append("optionValueId", color);
        const res = await uploadAction({}, fd);
        if (res.ok) ok++;
        else errors.push(`“${file.name}”: ${res.error ?? "no se pudo subir."}`);
      } catch (err) {
        errors.push(err instanceof ImagePrepError ? err.message : `“${file.name}” ${NETWORK_ERROR}`);
      }
      setStatus({ kind: "working", done: i + 1, total: files.length });
    }
    for (const f of files) URL.revokeObjectURL(f.preview);
    setFiles([]);
    if (inputRef.current) inputRef.current.value = "";
    setStatus({ kind: "done", ok, errors });
    router.refresh();
  }

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        pick(e.dataTransfer.files);
      }}
      className={`flex flex-col gap-4 rounded-xl border border-dashed p-4 transition ${
        dragging ? "border-laguna bg-laguna-clara/50" : "border-laguna/50 bg-laguna-clara/20"
      }`}
    >
      <div className="flex flex-wrap items-end gap-4">
        <label className="flex min-w-60 flex-1 flex-col gap-1.5 text-sm font-medium">
          Elegí o arrastrá fotos (se achican solas antes de subir)
          <input
            ref={inputRef}
            type="file"
            multiple
            accept="image/*"
            disabled={working}
            onChange={(e) => pick(e.target.files)}
            className="text-sm file:mr-3 file:rounded-full file:border-0 file:bg-marea file:px-4 file:py-2 file:text-espuma"
          />
        </label>
        {colorValues.length > 0 && (
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            ¿De qué color son?
            <select value={color} onChange={(e) => setColor(e.target.value)} disabled={working} className={`${inputClass} w-48`}>
              <option value="">De todos los colores</option>
              {colorValues.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </label>
        )}
        <button
          type="button"
          onClick={upload}
          disabled={!files.length || working}
          className="h-11 rounded-full bg-laguna-honda px-6 text-sm font-medium text-espuma transition hover:bg-marea disabled:opacity-50"
        >
          {working ? `Subiendo ${status.done + 1} de ${status.total}…` : files.length > 1 ? `Subir ${files.length} fotos` : "Subir"}
        </button>
      </div>

      {working && (
        <div className="h-1.5 overflow-hidden rounded-full bg-white" role="progressbar" aria-valuemin={0} aria-valuemax={status.total} aria-valuenow={status.done}>
          <div className="h-full bg-laguna-honda transition-all" style={{ width: `${(status.done / status.total) * 100}%` }} />
        </div>
      )}

      {files.length > 0 && (
        <div className="flex gap-2 overflow-x-auto">
          {files.map(({ preview, file }) => (
            // eslint-disable-next-line @next/next/no-img-element -- vista previa local (blob:)
            <img key={preview} src={preview} alt={file.name} className="h-24 w-20 shrink-0 rounded-md bg-white object-cover" />
          ))}
        </div>
      )}

      {status.kind === "done" && (
        <div role="status" className="flex flex-col gap-1 text-sm">
          {status.ok > 0 && <p className="text-laguna-honda">{status.ok === 1 ? "Foto subida." : `${status.ok} fotos subidas.`}</p>}
          {status.errors.map((e) => (
            <p key={e} className="text-alerta">
              {e}
            </p>
          ))}
        </div>
      )}
    </div>
  );
}
