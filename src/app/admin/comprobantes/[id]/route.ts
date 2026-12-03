import { getSession } from "@/server/auth/session";
import { getProof } from "@/server/orders/service";
import { readStored } from "@/server/storage";

export const dynamic = "force-dynamic";

/** Comprobantes de pago: privados, solo para la dueña logueada. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return new Response("No autorizado", { status: 401 });
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) return new Response("No encontrado", { status: 404 });
  const proof = await getProof(id);
  if (!proof || !proof.path.startsWith("proofs/")) return new Response("No encontrado", { status: 404 });
  const file = await readStored(proof.path);
  if (!file) return new Response("No encontrado", { status: 404 });
  return new Response(new Uint8Array(file.data), {
    headers: {
      "Content-Type": proof.mime,
      "Content-Disposition": `inline; filename="comprobante-${proof.orderId}-${proof.id}.${proof.path.split(".").pop()}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      // Se puede mostrar dentro del panel (mismo sitio). El visor de PDF del navegador
      // no funciona con sandbox ni con object-src 'none', así que al PDF solo se le limita el marco.
      "Content-Security-Policy":
        proof.mime === "application/pdf"
          ? "frame-ancestors 'self'"
          : "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; sandbox; frame-ancestors 'self'",
    },
  });
}
