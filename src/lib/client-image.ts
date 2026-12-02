/**
 * Achica una foto en el navegador antes de subirla: las del celular pesan 3–12 MB y
 * mandarlas así choca con los límites del servidor. El servidor igual la vuelve a
 * validar y re-codificar, esto solo aliviana el envío.
 */
const MAX_SIDE = 2400;
const SKIP_BELOW = 1.2 * 1024 * 1024;

export class ImagePrepError extends Error {}

function toBlob(canvas: HTMLCanvasElement, type: string, quality: number) {
  return new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));
}

export async function prepareImage(file: File): Promise<File> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    const heic = /\.(heic|heif)$/i.test(file.name) || /hei[cf]/i.test(file.type);
    throw new ImagePrepError(
      heic
        ? `“${file.name}” está en formato HEIC (iPhone). Subila desde el celular o exportala como JPG.`
        : `No se pudo leer “${file.name}”. Probá con un JPG o PNG.`,
    );
  }

  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const okFormat = /^image\/(jpeg|png|webp)$/.test(file.type);
  if (scale === 1 && okFormat && file.size <= SKIP_BELOW) {
    bitmap.close();
    return file;
  }

  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    bitmap.close();
    return file;
  }
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  // Algunos Safari no codifican WebP y devuelven PNG (pesado): en ese caso, JPG.
  let blob = await toBlob(canvas, "image/webp", 0.88);
  if (!blob || blob.type !== "image/webp") blob = await toBlob(canvas, "image/jpeg", 0.88);
  if (!blob) return file;
  const ext = blob.type === "image/webp" ? "webp" : "jpg";
  return new File([blob], file.name.replace(/\.[^.]+$/, "") + `.${ext}`, { type: blob.type });
}
