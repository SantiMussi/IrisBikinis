"use server";

import { z } from "zod";
import { fromZodError, type ActionResult } from "@/lib/action-result";
import { slugify } from "@/lib/slug";
import { parseARS } from "@/lib/money";
import { requireAdmin } from "@/server/auth/session";
import { revalidateStore } from "@/server/catalog/admin";
import { saveSettings, settingsSchemas, type SettingsKey } from "@/server/settings";

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const bool = (fd: FormData, k: string) => fd.get(k) === "on";
const money = (v: string) => (v === "" ? null : parseARS(v));

/** Traduce cada formulario a la forma guardada; zod valida largos y tipos. */
function readForm(key: SettingsKey, fd: FormData): unknown {
  switch (key) {
    case "bank":
      return {
        holder: str(fd, "holder"),
        bank: str(fd, "bank"),
        cbu: str(fd, "cbu").replace(/\s/g, ""),
        alias: str(fd, "alias"),
        cuit: str(fd, "cuit"),
        extraInstructions: str(fd, "extraInstructions"),
        proofWhatsapp: str(fd, "proofWhatsapp"),
      };
    case "contact":
      return {
        whatsapp: str(fd, "whatsapp"),
        email: str(fd, "email"),
        instagram: str(fd, "instagram").replace(/^@/, "").replace(/^https?:\/\/(www\.)?instagram\.com\//, "").replace(/\/.*$/, ""),
        location: str(fd, "location"),
      };
    case "shipping": {
      const names = fd.getAll("zoneName").map((v) => String(v).trim());
      const costs = fd.getAll("zoneCost").map((v) => String(v).trim());
      const ids = fd.getAll("zoneId").map((v) => String(v).trim());
      const used = new Set<string>();
      const zones = names
        .map((name, i) => {
          if (!name) return null;
          let id = ids[i] || slugify(name) || `zona-${i + 1}`;
          while (used.has(id)) id += "-2";
          used.add(id);
          return { id: id.slice(0, 40), name, cost: money(costs[i] ?? "") ?? 0 };
        })
        .filter(Boolean);
      return {
        pickupEnabled: bool(fd, "pickupEnabled"),
        pickupAddress: str(fd, "pickupAddress"),
        pickupInstructions: str(fd, "pickupInstructions"),
        deliveryEnabled: bool(fd, "deliveryEnabled"),
        zones,
        freeShippingFrom: money(str(fd, "freeShippingFrom")),
      };
    }
    case "orders":
      return {
        reservationHours: Number(str(fd, "reservationHours")),
        lowStockThreshold: Number(str(fd, "lowStockThreshold")),
      };
    case "texts":
      return {
        announcement: str(fd, "announcement")
          .split("\n")
          .map((l) => l.trim())
          .filter(Boolean)
          .slice(0, 6),
        heroTitle: str(fd, "heroTitle"),
        heroSubtitle: str(fd, "heroSubtitle"),
        about: str(fd, "about").replace(/\r\n/g, "\n"),
      };
  }
}

const extraChecks: Partial<Record<SettingsKey, z.ZodType>> = {
  bank: z
    .object({ cbu: z.string(), alias: z.string() })
    .refine((v) => v.cbu === "" || /^\d{22}$/.test(v.cbu), { path: ["cbu"], message: "El CBU/CVU tiene 22 números." })
    .refine((v) => v.alias === "" || /^[a-zA-Z0-9.-]{6,20}$/.test(v.alias), { path: ["alias"], message: "El alias tiene de 6 a 20 letras, números, puntos o guiones." }),
  contact: z.object({ email: z.string() }).refine((v) => v.email === "" || z.string().email().safeParse(v.email).success, {
    path: ["email"],
    message: "Revisá el mail.",
  }),
};

export async function saveSettingsAction(key: SettingsKey, _prev: ActionResult, fd: FormData): Promise<ActionResult> {
  await requireAdmin();
  let raw: unknown;
  try {
    raw = readForm(key, fd);
  } catch {
    return { error: "Revisá los montos: solo números, sin centavos." };
  }
  const extra = extraChecks[key]?.safeParse(raw);
  if (extra && !extra.success) return fromZodError(extra.error);
  const parsed = settingsSchemas[key].safeParse(raw);
  if (!parsed.success) return fromZodError(parsed.error);
  try {
    await saveSettings(key, parsed.data as never);
  } catch (err) {
    console.error(err);
    return { error: "No se pudo guardar. Probá de nuevo en un momento." };
  }
  revalidateStore();
  return { ok: true, message: "Guardado." };
}
