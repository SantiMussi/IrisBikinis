"use server";

import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { z } from "zod";
import { hashPassword, verifyPassword } from "@/server/auth/password";
import { createSession, destroySession } from "@/server/auth/session";
import { getDb, schema } from "@/server/db";
import { rateLimit, resetRateLimit } from "@/server/security/rate-limit";
import { clientIp } from "@/server/security/request";

export type LoginState = { error?: string; email?: string };

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(160),
  password: z.string().min(1).max(200),
});

// Hash de relleno: si el mail no existe igual se verifica algo, para no revelar por tiempos qué mails existen.
let dummyHash: Promise<string> | null = null;
const getDummyHash = () => (dummyHash ??= hashPassword("iris-dummy-password-for-timing"));

const GENERIC_ERROR = "El mail o la contraseña no son correctos.";

export async function loginAction(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const parsed = loginSchema.safeParse({ email: formData.get("email"), password: formData.get("password") });
  const email = String(formData.get("email") ?? "").slice(0, 160);
  if (!parsed.success) return { error: GENERIC_ERROR, email };

  const ip = await clientIp();
  const byIp = await rateLimit(`login:ip:${ip}`, 20, 15 * 60);
  const byEmail = await rateLimit(`login:email:${parsed.data.email}`, 5, 15 * 60);
  if (!byIp.ok || !byEmail.ok) {
    const minutes = Math.ceil(Math.max(byIp.retryAfterSec, byEmail.retryAfterSec) / 60);
    return { error: `Demasiados intentos. Probá de nuevo en ${minutes} min.`, email };
  }

  const [user] = await getDb()
    .select({ id: schema.adminUsers.id, passwordHash: schema.adminUsers.passwordHash })
    .from(schema.adminUsers)
    .where(eq(schema.adminUsers.email, parsed.data.email))
    .limit(1);

  const ok = await verifyPassword(user?.passwordHash ?? (await getDummyHash()), parsed.data.password);
  if (!user || !ok) return { error: GENERIC_ERROR, email };

  await resetRateLimit(`login:email:${parsed.data.email}`);
  await createSession(user.id);

  const next = String(formData.get("next") ?? "");
  redirect(next.startsWith("/admin") && !next.startsWith("//") ? next : "/admin");
}

export async function logoutAction() {
  await destroySession();
  redirect("/admin/login");
}
