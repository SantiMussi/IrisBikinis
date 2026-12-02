import "server-only";
import { hash, verify } from "@node-rs/argon2";

// Parámetros OWASP para argon2id (19 MiB, 2 iteraciones).
const OPTS = { memoryCost: 19456, timeCost: 2, parallelism: 1 } as const;

export function hashPassword(plain: string) {
  return hash(plain, OPTS);
}

export async function verifyPassword(hashed: string, plain: string) {
  try {
    return await verify(hashed, plain);
  } catch {
    return false;
  }
}
