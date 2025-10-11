import { query } from "../config/database";

/**
 * Database model interfaces
 */
export interface ConversationRecord {
  id: string;
  session_id: string;
  created_at: Date;
  updated_at: Date;
}

export interface MessageRecord {
  id: string;
  conversation_id: string;
  role: "user" | "model";
  content: string;
  created_at: Date;
}

/**
 * Database schema creation SQL
 */
export const CREATE_CONVERSATIONS_TABLE = `
  CREATE TABLE IF NOT EXISTS conversations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id VARCHAR(255) UNIQUE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
  );
`;

export const CREATE_MESSAGES_TABLE = `
  CREATE TABLE IF NOT EXISTS messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
    role VARCHAR(10) NOT NULL CHECK (role IN ('user', 'model')),
    content TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
  );
`;

export const CREATE_INDEXES = `
  CREATE INDEX IF NOT EXISTS idx_conversations_session_id ON conversations(session_id);
  CREATE INDEX IF NOT EXISTS idx_messages_conversation_id ON messages(conversation_id);
  CREATE INDEX IF NOT EXISTS idx_messages_created_at ON messages(created_at);
  CREATE INDEX IF NOT EXISTS idx_conversations_updated_at ON conversations(updated_at);
`;

/**
 * Initialize database tables and indexes
 */
export async function initializeDatabase(): Promise<void> {
  try {
    console.log("🔧 Initializing database schema...");

    // Create tables
    await query(CREATE_CONVERSATIONS_TABLE);
    await query(CREATE_MESSAGES_TABLE);

    // Create indexes
    await query(CREATE_INDEXES);

    console.log("✅ Database schema initialized successfully");
  } catch (error) {
    console.error("❌ Error initializing database schema:", error);
    throw error;
  }
}

/**
 * Conversation database operations
 */
export class ConversationModel {
  /**
   * Find conversation by session ID
   */
  static async findBySessionId(
    sessionId: string
  ): Promise<ConversationRecord | null> {
    const result = await query(
      "SELECT * FROM conversations WHERE session_id = $1",
      [sessionId]
    );

    return result.rows[0] || null;
  }

  /**
   * Create new conversation
   */
  static async create(sessionId: string): Promise<ConversationRecord> {
    const result = await query(
      `INSERT INTO conversations (session_id) 
       VALUES ($1) 
       RETURNING *`,
      [sessionId]
    );

    return result.rows[0];
  }

  /**
   * Update conversation timestamp
   */
  static async updateTimestamp(sessionId: string): Promise<ConversationRecord> {
    const result = await query(
      `UPDATE conversations 
       SET updated_at = NOW() 
       WHERE session_id = $1 
       RETURNING *`,
      [sessionId]
    );

    if (result.rows.length === 0) {
      throw new Error(`Conversation with session_id ${sessionId} not found`);
    }

    return result.rows[0];
  }

  /**
   * Delete conversation and all associated messages
   */
  static async delete(sessionId: string): Promise<boolean> {
    const result = await query(
      "DELETE FROM conversations WHERE session_id = $1",
      [sessionId]
    );

    return result.rowCount > 0;
  }

  /**
   * Get all active conversations (for monitoring)
   */
  static async getAll(): Promise<ConversationRecord[]> {
    const result = await query(
      "SELECT * FROM conversations ORDER BY updated_at DESC"
    );

    return result.rows;
  }

  /**
   * Get conversation count
   */
  static async getCount(): Promise<number> {
    const result = await query("SELECT COUNT(*) as count FROM conversations");
    return parseInt(result.rows[0].count);
  }
}

/**
 * Message database operations
 */
export class MessageModel {
  /**
   * Get all messages for a conversation
   */
  static async getByConversationId(
    conversationId: string
  ): Promise<MessageRecord[]> {
    const result = await query(
      "SELECT * FROM messages WHERE conversation_id = $1 ORDER BY created_at ASC",
      [conversationId]
    );

    return result.rows;
  }

  /**
   * Add message to conversation
   */
  static async create(
    conversationId: string,
    role: "user" | "model",
    content: string
  ): Promise<MessageRecord> {
    const result = await query(
      "INSERT INTO messages (conversation_id, role, content) VALUES ($1, $2, $3) RETURNING *",
      [conversationId, role, content]
    );

    return result.rows[0];
  }

  /**
   * Get message count for a conversation
   */
  static async getCountByConversationId(
    conversationId: string
  ): Promise<number> {
    const result = await query(
      "SELECT COUNT(*) as count FROM messages WHERE conversation_id = $1",
      [conversationId]
    );

    return parseInt(result.rows[0].count);
  }

  /**
   * Delete all messages for a conversation
   */
  static async deleteByConversationId(conversationId: string): Promise<number> {
    const result = await query(
      "DELETE FROM messages WHERE conversation_id = $1",
      [conversationId]
    );

    return result.rowCount;
  }
}
