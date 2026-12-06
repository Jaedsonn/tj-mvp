import type { Pool } from "pg";
import { INITIAL_STATE, type ChatMessage, type ConversationState, type Role } from "../domain/types.js";
import { ConcurrencyError } from "../lib/errors.js";
import {
  parseState,
  type ConversationRecord,
  type ConversationRepository,
  type NewMessage,
} from "./conversationRepository.js";

interface ConversationRow {
  id: string;
  session_id: string;
  current_node: string;
  collected_data: unknown;
  version: number;
  created_at: Date;
  updated_at: Date;
}

function toRecord(row: ConversationRow): ConversationRecord {
  return {
    id: row.id,
    sessionId: row.session_id,
    state: parseState(row.current_node, row.collected_data),
    version: row.version,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export class PostgresConversationRepository implements ConversationRepository {
  constructor(private readonly pool: Pool) {}

  async findBySessionId(sessionId: string) {
    const { rows } = await this.pool.query<ConversationRow>(
      "SELECT * FROM conversations WHERE session_id = $1",
      [sessionId],
    );
    return rows[0] ? toRecord(rows[0]) : null;
  }

  async getOrCreate(sessionId: string) {
    // Upsert atômico: o antigo "SELECT e depois INSERT" quebrava com violação de
    // UNIQUE quando duas requisições da mesma sessão chegavam juntas.
    const { rows } = await this.pool.query<ConversationRow>(
      `INSERT INTO conversations (session_id) VALUES ($1)
       ON CONFLICT (session_id) DO UPDATE SET session_id = EXCLUDED.session_id
       RETURNING *`,
      [sessionId],
    );
    return toRecord(rows[0]!);
  }

  async saveTurn(record: ConversationRecord, state: ConversationState, messages: NewMessage[]) {
    const client = await this.pool.connect();
    try {
      await client.query("BEGIN");
      const { rows } = await client.query<ConversationRow>(
        `UPDATE conversations
            SET current_node = $1, collected_data = $2, version = version + 1, updated_at = NOW()
          WHERE id = $3 AND version = $4
          RETURNING *`,
        [state.stage, JSON.stringify(state.data), record.id, record.version],
      );
      if (!rows[0]) throw new ConcurrencyError();

      if (messages.length > 0) {
        // Um único INSERT multi-linha; `seq` (identity) garante a ordem entre elas.
        const values = messages.map((_, i) => `($1, $${i * 2 + 2}, $${i * 2 + 3})`).join(", ");
        await client.query(
          `INSERT INTO messages (conversation_id, role, content) VALUES ${values}`,
          [record.id, ...messages.flatMap((m) => [m.role, m.content])],
        );
      }
      await client.query("COMMIT");
      return toRecord(rows[0]);
    } catch (err) {
      await client.query("ROLLBACK").catch(() => {});
      throw err;
    } finally {
      client.release();
    }
  }

  async getMessages(conversationId: string, limit = 100): Promise<ChatMessage[]> {
    // Antes: carregava TODAS as mensagens e fazia slice em memória.
    const { rows } = await this.pool.query<{ role: Role; content: string; created_at: Date }>(
      `SELECT role, content, created_at FROM (
         SELECT role, content, created_at, seq FROM messages
          WHERE conversation_id = $1 ORDER BY seq DESC LIMIT $2
       ) recent ORDER BY seq ASC`,
      [conversationId, limit],
    );
    return rows.map((r) => ({ role: r.role, content: r.content, createdAt: r.created_at }));
  }

  async countMessages(conversationId: string) {
    const { rows } = await this.pool.query<{ count: string }>(
      "SELECT COUNT(*) AS count FROM messages WHERE conversation_id = $1",
      [conversationId],
    );
    return Number(rows[0]?.count ?? 0);
  }

  async resetState(sessionId: string) {
    const { rows } = await this.pool.query<ConversationRow>(
      `UPDATE conversations
          SET current_node = $1, collected_data = $2, version = version + 1, updated_at = NOW()
        WHERE session_id = $3
        RETURNING *`,
      [INITIAL_STATE.stage, JSON.stringify(INITIAL_STATE.data), sessionId],
    );
    return rows[0] ? toRecord(rows[0]) : null;
  }

  async delete(sessionId: string) {
    const { rowCount } = await this.pool.query("DELETE FROM conversations WHERE session_id = $1", [sessionId]);
    return (rowCount ?? 0) > 0;
  }

  async ping() {
    try {
      await this.pool.query("SELECT 1");
      return true;
    } catch {
      return false;
    }
  }
}
