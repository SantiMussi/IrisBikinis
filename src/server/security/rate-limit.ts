import "server-only";
import { sql } from "drizzle-orm";
import { getDb } from "@/server/db";

export type RateLimitResult = { ok: boolean; remaining: number; retryAfterSec: number };

/**
 * Ventana fija guardada en MySQL (no hay Redis en Hostinger y sobrevive a reinicios).
 * Un solo UPSERT atómico: si la ventana venció, reinicia el contador.
 */
export async function rateLimit(key: string, limit: number, windowSec: number): Promise<RateLimitResult> {
  const db = getDb();
  const k = key.slice(0, 191);
  await db.execute(sql`
    INSERT INTO rate_limits (\`key\`, \`count\`, reset_at)
    VALUES (${k}, 1, UTC_TIMESTAMP() + INTERVAL ${windowSec} SECOND)
    ON DUPLICATE KEY UPDATE
      \`count\` = IF(reset_at <= UTC_TIMESTAMP(), 1, \`count\` + 1),
      reset_at = IF(reset_at <= UTC_TIMESTAMP(), UTC_TIMESTAMP() + INTERVAL ${windowSec} SECOND, reset_at)
  `);
  const [rows] = (await db.execute(
    sql`SELECT \`count\`, GREATEST(TIMESTAMPDIFF(SECOND, UTC_TIMESTAMP(), reset_at), 0) AS ttl FROM rate_limits WHERE \`key\` = ${k}`,
  )) as unknown as [Array<{ count: number; ttl: number }>];
  const row = rows[0] ?? { count: 1, ttl: windowSec };
  return {
    ok: row.count <= limit,
    remaining: Math.max(limit - row.count, 0),
    retryAfterSec: Number(row.ttl),
  };
}

export async function resetRateLimit(key: string) {
  await getDb().execute(sql`DELETE FROM rate_limits WHERE \`key\` = ${key.slice(0, 191)}`);
}

/** Limpieza oportunista (la llama el cron). */
export async function purgeExpiredRateLimits() {
  await getDb().execute(sql`DELETE FROM rate_limits WHERE reset_at < UTC_TIMESTAMP() - INTERVAL 1 DAY`);
}
