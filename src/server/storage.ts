import "server-only";
import { randomBytes } from "node:crypto";
import { mkdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp, { type OutputInfo } from "sharp";
import { env } from "@/server/env";

/** Carpetas públicas (se sirven en /media). Los comprobantes van en "proofs", que nunca es pública. */
export const PUBLIC_FOLDERS = ["products", "collections"] as const;
export type StorageFolder = (typeof PUBLIC_FOLDERS)[number] | "proofs";

export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

export function storageRoot() {
  // El storage vive fuera del proyecto: no hay que incluirlo en el build.
  return path.resolve(/*turbopackIgnore: true*/ env().STORAGE_DIR);
}

/** Resuelve una ruta relativa dentro del storage y rechaza cualquier intento de salir de él. */
export function resolveStoragePath(relative: string): string | null {
  if (!relative || relative.includes("\0")) return null;
  const root = storageRoot();
  const full = path.resolve(root, relative);
  if (!full.startsWith(root + path.sep)) return null;
  return full;
}

type Sniffed = "jpeg" | "png" | "webp" | "avif" | "pdf" | null;

/** Detecta el tipo real por los primeros bytes, sin confiar en la extensión ni en el MIME del navegador. */
export function sniffFileType(buf: Buffer): Sniffed {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "jpeg";
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  if (buf.toString("ascii", 0, 4) === "RIFF" && buf.toString("ascii", 8, 12) === "WEBP") return "webp";
  if (buf.toString("ascii", 4, 8) === "ftyp" && /avi[fs]/.test(buf.toString("ascii", 8, 12))) return "avif";
  if (buf.toString("ascii", 0, 5) === "%PDF-") return "pdf";
  return null;
}

export class UploadError extends Error {}

export type StoredImage = { path: string; width: number; height: number };

/**
 * Valida y re-codifica una imagen a WebP (máx. 2000 px, sin metadatos EXIF).
 * Re-codificar descarta cualquier contenido extra que viniera escondido en el archivo.
 */
export async function storeImage(file: File, folder: "products" | "collections", subdir: string): Promise<StoredImage> {
  if (file.size === 0) throw new UploadError("El archivo está vacío.");
  if (file.size > MAX_IMAGE_BYTES) throw new UploadError("La imagen supera los 10 MB.");
  const buf = Buffer.from(await file.arrayBuffer());
  const type = sniffFileType(buf);
  if (!type || type === "pdf") throw new UploadError("Formato no soportado. Subí JPG, PNG, WebP o AVIF.");

  let data: Buffer;
  let info: OutputInfo;
  try {
    ({ data, info } = await sharp(buf, { limitInputPixels: 80_000_000 })
      .rotate()
      .resize({ width: 2000, height: 2500, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer({ resolveWithObject: true }));
  } catch (err) {
    console.error("[storage] sharp", err);
    throw new UploadError("No se pudo procesar la imagen. Probá exportarla de nuevo como JPG.");
  }

  const rel = path.posix.join(folder, subdir, `${randomBytes(10).toString("hex")}.webp`);
  const full = resolveStoragePath(rel);
  if (!full) throw new UploadError("Ruta inválida.");
  try {
    await mkdir(/*turbopackIgnore: true*/ path.dirname(full), { recursive: true });
    await writeFile(/*turbopackIgnore: true*/ full, data);
  } catch (err) {
    console.error("[storage] write", full, err);
    const code = (err as NodeJS.ErrnoException).code;
    throw new UploadError(
      code === "EACCES" || code === "EPERM" || code === "EROFS"
        ? "El servidor no tiene permiso para guardar fotos en la carpeta configurada (STORAGE_DIR)."
        : code === "ENOSPC" || code === "EDQUOT"
          ? "No queda espacio en el hosting para guardar fotos."
          : "No se pudo guardar la foto en el servidor.",
    );
  }
  return { path: rel, width: info.width, height: info.height };
}

export async function deleteStored(relative: string) {
  const full = resolveStoragePath(relative);
  if (full) await rm(/*turbopackIgnore: true*/ full, { force: true });
}

export async function readStored(relative: string) {
  const full = resolveStoragePath(relative);
  if (!full) return null;
  try {
    const [data, info] = await Promise.all([readFile(/*turbopackIgnore: true*/ full), stat(/*turbopackIgnore: true*/ full)]);
    return { data, mtime: info.mtime };
  } catch {
    return null;
  }
}

/** URL pública de una imagen guardada. */
export function mediaUrl(relative: string) {
  return `/media/${relative}`;
}

const PROOF_TYPES = { jpeg: ["jpg", "image/jpeg"], png: ["png", "image/png"], webp: ["webp", "image/webp"], avif: ["avif", "image/avif"], pdf: ["pdf", "application/pdf"] } as const;

/**
 * Guarda un comprobante de pago tal cual (es un documento: no se re-codifica), en la
 * carpeta privada "proofs". Solo imágenes o PDF, detectados por sus bytes.
 */
export async function storeProof(file: File, orderId: number) {
  if (file.size === 0) throw new UploadError("El archivo está vacío.");
  if (file.size > MAX_IMAGE_BYTES) throw new UploadError("El archivo supera los 10 MB.");
  const buf = Buffer.from(await file.arrayBuffer());
  const type = sniffFileType(buf);
  if (!type) throw new UploadError("Subí una foto (JPG, PNG, WebP) o un PDF.");
  const [ext, mime] = PROOF_TYPES[type];
  const rel = path.posix.join("proofs", String(orderId), `${randomBytes(10).toString("hex")}.${ext}`);
  const full = resolveStoragePath(rel);
  if (!full) throw new UploadError("Ruta inválida.");
  try {
    await mkdir(/*turbopackIgnore: true*/ path.dirname(full), { recursive: true });
    await writeFile(/*turbopackIgnore: true*/ full, buf);
  } catch (err) {
    console.error("[storage] proof", err);
    throw new UploadError("No pudimos guardar el archivo. Probá de nuevo o mandalo por WhatsApp.");
  }
  return { path: rel, mime, size: file.size };
}
