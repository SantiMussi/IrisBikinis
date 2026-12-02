import { getAvailability } from "@/server/catalog/public";

export const dynamic = "force-dynamic";

/** Stock disponible por variante: la ficha lo consulta al abrirse y al volver a la pestaña. */
export async function GET(_req: Request, { params }: { params: Promise<{ productId: string }> }) {
  const id = Number((await params).productId);
  if (!Number.isInteger(id) || id <= 0) return Response.json({}, { status: 400 });
  const availability = await getAvailability(id);
  return Response.json(availability, { headers: { "Cache-Control": "no-store" } });
}
