import { timingSafeEqual } from "node:crypto";
import { env } from "@/server/env";
import { expireOverdueOrders } from "@/server/orders/service";
import { purgeExpiredRateLimits } from "@/server/security/rate-limit";

export const dynamic = "force-dynamic";

function authorized(req: Request) {
  const secret = env().CRON_SECRET;
  if (!secret) return false;
  const header = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  const query = new URL(req.url).searchParams.get("key");
  const given = header || query || "";
  const a = Buffer.from(given);
  const b = Buffer.from(secret);
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * Vence los pedidos impagos y libera su stock. Lo llama el cron de hPanel cada 15 minutos:
 *   curl -fsS -H "Authorization: Bearer $CRON_SECRET" https://TU-DOMINIO/api/cron/expire
 */
async function handle(req: Request) {
  if (!authorized(req)) return Response.json({ error: "unauthorized" }, { status: 401 });
  const expired = await expireOverdueOrders();
  await purgeExpiredRateLimits().catch(() => {});
  return Response.json({ ok: true, expired }, { headers: { "Cache-Control": "no-store" } });
}

export const GET = handle;
export const POST = handle;
