import "server-only";
import { drizzle, type MySql2Database } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
import { env } from "@/server/env";
import * as schema from "./schema";

export type DB = MySql2Database<typeof schema>;

// Un solo pool por proceso, también con hot reload en desarrollo.
const globalForDb = globalThis as unknown as { irisPool?: mysql.Pool; irisDb?: DB };

export function getDb(): DB {
  if (!globalForDb.irisDb) {
    const pool =
      globalForDb.irisPool ??
      mysql.createPool({
        uri: env().DATABASE_URL,
        connectionLimit: 5, // Hostinger limita conexiones por usuario
        timezone: "Z",
        dateStrings: false,
      });
    // Todas las fechas en UTC, también las que pone MySQL con CURRENT_TIMESTAMP.
    if (!globalForDb.irisPool) {
      pool.pool.on("connection", (conn) => {
        conn.query("SET time_zone = '+00:00'");
      });
    }
    globalForDb.irisPool = pool;
    globalForDb.irisDb = drizzle(pool, { schema, mode: "default" });
  }
  return globalForDb.irisDb;
}

export { schema };
