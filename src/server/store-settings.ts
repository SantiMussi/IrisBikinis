import "server-only";
import { cache } from "react";
import { defaultSettings, getSettings, type Settings, type SettingsKey } from "@/server/settings";

/** Configuración para la tienda: si la base falla, usa los valores por defecto en vez de romper la página. */
export const storeSettings = cache(async <K extends SettingsKey>(key: K): Promise<Settings<K>> => {
  try {
    return await getSettings(key);
  } catch (err) {
    console.error("[settings]", err);
    return defaultSettings(key);
  }
});
