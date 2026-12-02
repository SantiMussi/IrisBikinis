/** Carga datos iniciales que no pisan nada existente: configuración por defecto y categorías base. */
import "dotenv/config";
import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
import { categories, settings } from "../src/server/db/schema";

const DEFAULT_SETTINGS: Record<string, unknown> = {
  bank: { holder: "", bank: "", cbu: "", alias: "", cuit: "", extraInstructions: "" },
  shipping: {
    pickupEnabled: true,
    pickupAddress: "Castelar, Buenos Aires",
    pickupInstructions: "",
    deliveryEnabled: true,
    zones: [
      { id: "caba", name: "CABA", cost: 0 },
      { id: "gba", name: "GBA", cost: 0 },
      { id: "interior", name: "Interior del país", cost: 0 },
    ],
    freeShippingFrom: null,
  },
  orders: { reservationHours: 48, lowStockThreshold: 2 },
  contact: { whatsapp: "", email: "", instagram: "iris.bikiniss", location: "Castelar, Buenos Aires" },
  texts: {
    announcement: ["Envíos a todo el país", "Pagás por transferencia"],
    heroTitle: "Bikinis para tus días de playa",
    heroSubtitle: "Desde Castelar a todo el país.",
  },
};

const CATEGORIES = [
  { slug: "tops", name: "Tops", position: 1 },
  { slug: "bombachas", name: "Bombachas", position: 2 },
  { slug: "enterizas", name: "Enterizas", position: 3 },
  { slug: "conjuntos", name: "Conjuntos", position: 4 },
];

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
