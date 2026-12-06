import type { Pool } from "pg";
import { logger } from "../lib/logger.js";

interface Migration {
  id: number;
  name: string;
  sql: string;
}

/**
 * Migrations versionadas. Ficam em TS (e não em .sql) para irem junto no build
 * sem passo extra de cópia. Nunca altere uma migration já aplicada: crie outra.
 */
const MIGRATIONS: Migration[] = [
  {
    id: 1,
    name: "initial_schema",
    sql: `
      CREATE TABLE IF NOT EXISTS conversations (
        id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        session_id      VARCHAR(128) NOT NULL UNIQUE,
        current_node    VARCHAR(32)  NOT NULL DEFAULT 'CONFIRMATION',
        collected_data  JSONB        NOT NULL DEFAULT '{}'::jsonb,
        version         INTEGER      NOT NULL DEFAULT 0,
        created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
        updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS messages (
        id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        seq              BIGINT GENERATED ALWAYS AS IDENTITY,
        conversation_id  UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
        role             VARCHAR(10) NOT NULL CHECK (role IN ('user', 'model')),
        content          TEXT NOT NULL,
        created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE INDEX IF NOT EXISTS idx_messages_conversation_seq ON messages (conversation_id, seq);
      CREATE INDEX IF NOT EXISTS idx_conversations_updated_at ON conversations (updated_at);
    `,
  },
];

// Chave arbitrária para o advisory lock: impede duas instâncias migrando juntas.
const MIGRATION_LOCK_KEY = 727_001;

export async function runMigrations(pool: Pool): Promise<void> {
  const client = await pool.connect();
  try {
    await client.query("SELECT pg_advisory_lock($1)", [MIGRATION_LOCK_KEY]);
    await client.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        id INTEGER PRIMARY KEY,
        name TEXT NOT NULL,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )`);

    const { rows } = await client.query<{ id: number }>("SELECT id FROM schema_migrations");
    const applied = new Set(rows.map((r) => r.id));

    for (const migration of MIGRATIONS) {
      if (applied.has(migration.id)) continue;
      await client.query("BEGIN");
      try {
        await client.query(migration.sql);
        await client.query("INSERT INTO schema_migrations (id, name) VALUES ($1, $2)", [
          migration.id,
          migration.name,
        ]);
        await client.query("COMMIT");
        logger.info({ migration: migration.name }, "Migration aplicada");
      } catch (err) {
        await client.query("ROLLBACK");
        throw err;
      }
    }
  } finally {
    await client.query("SELECT pg_advisory_unlock($1)", [MIGRATION_LOCK_KEY]).catch(() => {});
    client.release();
  }
}
