import "server-only";
import { z } from "zod";

const schema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  APP_URL: z.string().url().default("http://localhost:3000"),
  DATABASE_URL: z.string().min(1, "Falta DATABASE_URL"),
  SESSION_SECRET: z.string().min(32, "SESSION_SECRET debe tener al menos 32 caracteres"),
  CRON_SECRET: z.string().min(16).optional(),
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.coerce.number().default(465),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  MAIL_FROM: z.string().default("Iris Bikinis <pedidos@example.com>"),
  STORAGE_DIR: z.string().default("./storage"),
  /** Avisos de pedidos por WhatsApp (CallMeBot). Opcionales. */
  CALLMEBOT_PHONE: z.string().optional(),
  CALLMEBOT_APIKEY: z.string().optional(),
});

let cached: z.infer<typeof schema> | null = null;

/** Se valida la primera vez que se usa, para que `next build` no exija secretos. */
export function env() {
  if (!cached) {
    const parsed = schema.safeParse(process.env);
    if (!parsed.success) {
      const issues = parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("\n");
      throw new Error(`Variables de entorno inválidas:\n${issues}`);
    }
    cached = parsed.data;
  }
  return cached;
}
