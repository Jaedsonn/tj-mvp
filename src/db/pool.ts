import { Pool, type PoolConfig } from "pg";
import type { Env } from "../config/env.js";
import { logger } from "../lib/logger.js";

export function createPool(env: Env): Pool {
  const base: PoolConfig = env.DATABASE_URL
    ? { connectionString: env.DATABASE_URL }
    : {
        host: env.DB_HOST,
        port: env.DB_PORT,
        user: env.DB_USER,
        password: env.DB_PASSWORD,
        database: env.DB_NAME,
      };

  const pool = new Pool({
    ...base,
    max: env.DB_POOL_MAX,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 5_000,
    ssl: env.DB_SSL ? { rejectUnauthorized: false } : undefined,
  });

  // Sem este listener, um erro em conexão ociosa derruba o processo.
  pool.on("error", (err) => logger.error({ err }, "Erro inesperado em conexão ociosa do PostgreSQL"));
  return pool;
}

export async function pingDatabase(pool: Pool): Promise<boolean> {
  try {
    await pool.query("SELECT 1");
    return true;
  } catch {
    return false;
  }
}
