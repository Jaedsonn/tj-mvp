export interface ChatMessage {
  role: "user" | "model";
  parts: { text: string }[];
}

export interface SimpleMessage {
  role: "user" | "model";
  content: string;
}

export interface ConversationState {
  sessionId: string;
  history: ChatMessage[];
  messageCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface ChatRequest {
  sessionId?: string;
  message: string;
  useHistory?: boolean;
}

export interface ChatResponse {
  sessionId: string;
  message: string;
  messageCount: number;
  timestamp: string;
}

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

export interface ConversationNode {
  [key: string]: any;
}
