/**
 * Genera SQL para pegar en phpMyAdmin (cuando no hay acceso remoto a MySQL).
 *   npm run sql:setup          → docs/sql/setup.sql: migraciones pendientes + datos iniciales
 *   npm run sql:admin          → imprime el INSERT de la dueña (pide mail, nombre y contraseña)
 *
 * Las migraciones se registran en __drizzle_migrations igual que lo hace `npm run db:migrate`,
 * así después se puede seguir con cualquiera de los dos caminos sin aplicar nada dos veces.
 */
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline/promises";
import { hash } from "@node-rs/argon2";
import { CATEGORIES, DEFAULT_SETTINGS } from "./seed-data";

const q = (v: string) => `'${v.replace(/\\/g, "\\\\").replace(/'/g, "''")}'`;

function setup() {
  const journal = JSON.parse(readFileSync("drizzle/meta/_journal.json", "utf8")) as {
    entries: { tag: string; when: number }[];
  };
  const out: string[] = [
    "-- Iris Bikinis: estructura + datos iniciales. Generado por `npm run sql:setup`.",
    "-- Pegar entero en phpMyAdmin → base → pestaña SQL → Continuar.",
    "SET time_zone = '+00:00';",
    "SET NAMES utf8mb4;",
    "",
    "CREATE TABLE IF NOT EXISTS `__drizzle_migrations` (",
    "  `id` serial PRIMARY KEY,",
    "  `hash` text NOT NULL,",
    "  `created_at` bigint",
    ");",
    "",
  ];

  for (const entry of journal.entries) {
    const file = readFileSync(`drizzle/${entry.tag}.sql`, "utf8");
    out.push(`-- ── Migración ${entry.tag} ──`);
    for (const stmt of file.split("--> statement-breakpoint")) {
      const s = stmt.trim();
      if (s) out.push(s.endsWith(";") ? s : `${s};`, "");
    }
    const h = createHash("sha256").update(file).digest("hex");
    out.push(`INSERT INTO \`__drizzle_migrations\` (\`hash\`, \`created_at\`) VALUES (${q(h)}, ${entry.when});`, "");
  }

  out.push("-- ── Datos iniciales (no pisan lo existente) ──");
  for (const [key, value] of Object.entries(DEFAULT_SETTINGS)) {
    out.push(`INSERT IGNORE INTO \`settings\` (\`key\`, \`value\`) VALUES (${q(key)}, ${q(JSON.stringify(value))});`);
  }
  for (const c of CATEGORIES) {
    out.push(`INSERT IGNORE INTO \`categories\` (\`slug\`, \`name\`, \`position\`) VALUES (${q(c.slug)}, ${q(c.name)}, ${c.position});`);
  }

  mkdirSync("docs/sql", { recursive: true });
  writeFileSync("docs/sql/setup.sql", out.join("\n") + "\n");
  console.log("✔ docs/sql/setup.sql generado");
}

async function admin() {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const email = (await rl.question("Mail: ")).trim().toLowerCase();
  const name = (await rl.question("Nombre: ")).trim();
  const password = process.env.ADMIN_PASSWORD ?? (await rl.question("Contraseña (mínimo 12 caracteres): "));
  rl.close();
  if (!/^\S+@\S+\.\S+$/.test(email)) throw new Error("Mail inválido");
  if (!name) throw new Error("Falta el nombre");
  if (password.length < 12) throw new Error("La contraseña debe tener al menos 12 caracteres");

  const passwordHash = await hash(password, { memoryCost: 19456, timeCost: 2, parallelism: 1 });
  console.log("\n-- Copiá desde acá y pegalo en phpMyAdmin → pestaña SQL:\n");
  console.log(
    `INSERT INTO \`admin_users\` (\`email\`, \`name\`, \`password_hash\`) VALUES (${q(email)}, ${q(name)}, ${q(passwordHash)})\n` +
      `  ON DUPLICATE KEY UPDATE \`name\` = VALUES(\`name\`), \`password_hash\` = VALUES(\`password_hash\`);\n` +
      `DELETE s FROM \`sessions\` s JOIN \`admin_users\` u ON u.id = s.user_id WHERE u.email = ${q(email)};\n`,
  );
}

const run = process.argv.includes("--admin") ? admin : async () => setup();
run().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
