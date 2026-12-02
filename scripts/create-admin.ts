/**
 * Crea o actualiza el usuario de la dueña.
 *   npm run admin:create -- --email dueña@mail.com --name "Iris"
 * Pide la contraseña por consola (o se toma de ADMIN_PASSWORD).
 */
import "dotenv/config";
import { createInterface } from "node:readline/promises";
import { hash } from "@node-rs/argon2";
import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
import { adminUsers, sessions } from "../src/server/db/schema";
import { eq } from "drizzle-orm";

function arg(name: string) {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : undefined;
}

async function main() {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const email = (arg("email") ?? (await rl.question("Mail: "))).trim().toLowerCase();
  const name = (arg("name") ?? (await rl.question("Nombre: "))).trim();
  const password = process.env.ADMIN_PASSWORD ?? (await rl.question("Contraseña (mínimo 12 caracteres): "));
  rl.close();

  if (!/^\S+@\S+\.\S+$/.test(email)) throw new Error("Mail inválido");
  if (!name) throw new Error("Falta el nombre");
  if (password.length < 12) throw new Error("La contraseña debe tener al menos 12 caracteres");

  const conn = await mysql.createConnection({ uri: process.env.DATABASE_URL! });
  const db = drizzle(conn);
  const passwordHash = await hash(password, { memoryCost: 19456, timeCost: 2, parallelism: 1 });

  const [existing] = await db.select({ id: adminUsers.id }).from(adminUsers).where(eq(adminUsers.email, email));
  if (existing) {
    await db.update(adminUsers).set({ name, passwordHash }).where(eq(adminUsers.id, existing.id));
    await db.delete(sessions).where(eq(sessions.userId, existing.id)); // cierra sesiones abiertas
    console.log(`✔ Admin actualizado: ${email}`);
  } else {
    await db.insert(adminUsers).values({ email, name, passwordHash });
    console.log(`✔ Admin creado: ${email}`);
  }
  await conn.end();
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
