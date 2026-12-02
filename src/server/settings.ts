import "server-only";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/server/db";

/** Todo lo que la dueña configura desde el panel. Nada de esto vive en el código. */
export const settingsSchemas = {
  bank: z.object({
    holder: z.string().max(120).default(""),
    bank: z.string().max(80).default(""),
    cbu: z.string().max(30).default(""),
    alias: z.string().max(60).default(""),
    cuit: z.string().max(20).default(""),
    extraInstructions: z.string().max(600).default(""),
    /** WhatsApp al que la clienta manda el comprobante (si está vacío, se usa el de contacto). */
    proofWhatsapp: z.string().max(30).default(""),
  }),
  shipping: z.object({
    pickupEnabled: z.boolean().default(true),
    pickupAddress: z.string().max(200).default("Castelar, Buenos Aires"),
    pickupInstructions: z.string().max(400).default(""),
    deliveryEnabled: z.boolean().default(true),
    zones: z
      .array(z.object({ id: z.string().max(40), name: z.string().max(80), cost: z.number().int().min(0) }))
      .default([]),
    freeShippingFrom: z.number().int().min(0).nullable().default(null),
  }),
  orders: z.object({
    reservationHours: z.number().int().min(1).max(240).default(48),
    lowStockThreshold: z.number().int().min(0).max(100).default(2),
  }),
  contact: z.object({
    whatsapp: z.string().max(30).default(""),
    email: z.string().max(160).default(""),
    instagram: z.string().max(80).default("iris.bikiniss"),
    location: z.string().max(120).default("Castelar, Buenos Aires"),
  }),
  texts: z.object({
    announcement: z.array(z.string().max(80)).default(["Envíos a todo el país", "Pagás por transferencia"]),
    heroTitle: z.string().max(120).default("Bikinis para tus días de playa"),
    heroSubtitle: z.string().max(200).default("Desde Castelar a todo el país."),
    about: z
      .string()
      .max(3000)
      .default(
        "Somos Iris, una marca de bikinis de Castelar.\n\nDiseñamos cada prenda por partes para que elijas tu talle arriba y abajo, y la combines como quieras.\n\nTenemos showroom en Castelar y hacemos envíos a todo el país.",
      ),
  }),
} as const;

export type SettingsKey = keyof typeof settingsSchemas;
export type Settings<K extends SettingsKey> = z.infer<(typeof settingsSchemas)[K]>;

export function defaultSettings<K extends SettingsKey>(key: K): Settings<K> {
  return settingsSchemas[key].parse({}) as Settings<K>;
}

export async function getSettings<K extends SettingsKey>(key: K): Promise<Settings<K>> {
  const [row] = await getDb().select().from(schema.settings).where(eq(schema.settings.key, key)).limit(1);
  const parsed = settingsSchemas[key].safeParse(row?.value ?? {});
  return (parsed.success ? parsed.data : defaultSettings(key)) as Settings<K>;
}

export async function saveSettings<K extends SettingsKey>(key: K, value: Settings<K>) {
  const data = settingsSchemas[key].parse(value);
  await getDb()
    .insert(schema.settings)
    .values({ key, value: data })
    .onDuplicateKeyUpdate({ set: { value: data } });
}
