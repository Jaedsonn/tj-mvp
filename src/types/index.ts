/**
 * Interface for chat messages following Google Gemini format
 */
export interface ChatMessage {
  role: "user" | "model";
  parts: { text: string }[];
}

/**
 * Simplified message format for database storage
 */
export interface SimpleMessage {
  role: "user" | "model";
  content: string;
}

/**
 * Interface for general conversation state management
 */
export interface ConversationState {
  sessionId: string;
  history: ChatMessage[];
  messageCount: number;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Request schema for chat endpoint
 */
export interface ChatRequest {
  sessionId?: string; // Optional: will be auto-generated if not provided
  message: string;
  useHistory?: boolean; // Optional: whether to include conversation history
}

/**
 * Response schema for chat endpoint
 */
export interface ChatResponse {
  sessionId: string;
  message: string;
  messageCount: number;
  timestamp: string;
}

/**
 * Database conversation record interface
 */
export interface ConversationRecord {
  id: string;
  session_id: string;
  created_at: Date;
  updated_at: Date;
}

/**
 * Database message record interface
 */
export interface MessageRecord {
  id: string;
  conversation_id: string;
  role: "user" | "model";
  content: string;
  created_at: Date;
}

/**
 * Conversation node mapping (legacy, kept for compatibility)
 */
export interface ConversationNode {
  [key: string]: any;
}
