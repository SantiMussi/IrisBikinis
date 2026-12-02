import "server-only";
import { createHmac, randomBytes } from "node:crypto";
import { and, eq, gt, lt } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { getDb, schema } from "@/server/db";
import { env } from "@/server/env";
import { clientIp, userAgent } from "@/server/security/request";

const SESSION_DAYS = 7;
const RENEW_WHEN_DAYS_LEFT = 3.5;
const DAY_MS = 24 * 60 * 60 * 1000;

export const SESSION_COOKIE = process.env.NODE_ENV === "production" ? "__Host-iris_admin" : "iris_admin";

/** Se guarda el HMAC del token: con la tabla sola no se puede armar una cookie válida. */
function sessionIdFromToken(token: string) {
  return createHmac("sha256", env().SESSION_SECRET).update(token).digest("hex");
}

async function setSessionCookie(token: string, expiresAt: Date) {
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function createSession(userId: number) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * DAY_MS);
  const db = getDb();
  await db.insert(schema.sessions).values({
    id: sessionIdFromToken(token),
    userId,
    expiresAt,
    ip: (await clientIp()).slice(0, 64),
    userAgent: await userAgent(),
  });
  await db.update(schema.adminUsers).set({ lastLoginAt: new Date() }).where(eq(schema.adminUsers.id, userId));
  // Limpieza oportunista de sesiones vencidas.
  await db.delete(schema.sessions).where(lt(schema.sessions.expiresAt, new Date()));
  await setSessionCookie(token, expiresAt);
}

export type AdminSession = { userId: number; email: string; name: string };

/** Valida la cookie contra la DB. Memoizado por request. */
export const getSession = cache(async (): Promise<AdminSession | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const db = getDb();
  const id = sessionIdFromToken(token);
  const [row] = await db
    .select({
      expiresAt: schema.sessions.expiresAt,
      userId: schema.adminUsers.id,
      email: schema.adminUsers.email,
      name: schema.adminUsers.name,
    })
    .from(schema.sessions)
    .innerJoin(schema.adminUsers, eq(schema.adminUsers.id, schema.sessions.userId))
    .where(and(eq(schema.sessions.id, id), gt(schema.sessions.expiresAt, new Date())))
    .limit(1);
  if (!row) return null;

  // Expiración deslizante: si queda poco, se extiende.
  if (row.expiresAt.getTime() - Date.now() < RENEW_WHEN_DAYS_LEFT * DAY_MS) {
    const expiresAt = new Date(Date.now() + SESSION_DAYS * DAY_MS);
    await db.update(schema.sessions).set({ expiresAt }).where(eq(schema.sessions.id, id));
    try {
      await setSessionCookie(token, expiresAt);
    } catch {
      // En un Server Component no se pueden escribir cookies; se renueva en la próxima acción.
    }
  }
  return { userId: row.userId, email: row.email, name: row.name };
});

/** Para páginas y acciones del admin: corta si no hay sesión. */
export async function requireAdmin(): Promise<AdminSession> {
  const session = await getSession();
  if (!session) redirect("/admin/login");
  return session;
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) {
    await getDb().delete(schema.sessions).where(eq(schema.sessions.id, sessionIdFromToken(token)));
  }
  jar.delete(SESSION_COOKIE);
}

export async function destroyAllSessionsForUser(userId: number) {
  await getDb().delete(schema.sessions).where(eq(schema.sessions.userId, userId));
}
