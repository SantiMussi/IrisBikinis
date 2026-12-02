/** Carga datos iniciales que no pisan nada existente: configuración por defecto y categorías base. */
import "dotenv/config";
import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
import { categories, settings } from "../src/server/db/schema";
import { CATEGORIES, DEFAULT_SETTINGS } from "./seed-data";

async function main() {
  const conn = await mysql.createConnection({ uri: process.env.DATABASE_URL! });
  const db = drizzle(conn);
  for (const [key, value] of Object.entries(DEFAULT_SETTINGS)) {
    await db.insert(settings).values({ key, value }).onDuplicateKeyUpdate({ set: { key } });
  }
  for (const c of CATEGORIES) {
    await db.insert(categories).values(c).onDuplicateKeyUpdate({ set: { slug: c.slug } });
  }
  await conn.end();
  console.log("✔ Seed aplicado");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
