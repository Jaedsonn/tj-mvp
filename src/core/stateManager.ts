import { ConversationState, ChatMessage, SimpleMessage } from "../types";
import { ConversationModel, MessageModel } from "../models/database";

/**
 * Convert database record to ConversationState
 */
async function recordToState(
  record: any,
  messages: any[]
): Promise<ConversationState> {
  const history: ChatMessage[] = messages.map((msg) => ({
    role: msg.role,
    parts: [{ text: msg.content }],
  }));

  return {
    sessionId: record.session_id,
    history,
    messageCount: messages.length,
    createdAt: record.created_at,
    updatedAt: record.updated_at,
  };
}

/**
 * Load conversation state from database or create a new one
 * @param sessionId - Unique session identifier
 * @returns ConversationState object
 */
export async function loadConversationState(
  sessionId: string
): Promise<ConversationState> {
  try {
    // Try to find existing conversation
    const existingConversation = await ConversationModel.findBySessionId(
      sessionId
    );

    if (existingConversation) {
      // Get conversation messages
      const messages = await MessageModel.getByConversationId(
        existingConversation.id
      );
      return await recordToState(existingConversation, messages);
    }

    // Create new conversation if it doesn't exist
    const newConversation = await ConversationModel.create(sessionId);

    // Return initial state (no welcome message for general chat)
    const initialState: ConversationState = {
      sessionId,
      history: [],
      messageCount: 0,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    return initialState;
  } catch (error) {
    console.error("Error loading conversation state:", error);
    throw new Error(
      `Failed to load conversation state for session ${sessionId}`
    );
  }
}

/**
 * Update conversation timestamp (simplified for general chat)
 * Creates conversation if it doesn't exist
 * @param sessionId - Unique session identifier
 */
export async function updateConversationTimestamp(
  sessionId: string
): Promise<void> {
  try {
    let conversation = await ConversationModel.findBySessionId(sessionId);

    // Create conversation if it doesn't exist
    if (!conversation) {
      conversation = await ConversationModel.create(sessionId);
    } else {
      // Update timestamp if conversation exists
      await ConversationModel.updateTimestamp(sessionId);
    }
  } catch (error) {
    console.error("Error updating conversation timestamp:", error);
  }
}

/**
 * Get conversation history in simple format for Gemini
 * @param sessionId - Session ID
 * @param limit - Maximum number of messages to retrieve
 * @returns Array of simple messages
 */
export async function getConversationHistory(
  sessionId: string,
  limit: number = 20
): Promise<SimpleMessage[]> {
  try {
    const conversation = await ConversationModel.findBySessionId(sessionId);

    if (!conversation) {
      return [];
    }

    const messages = await MessageModel.getByConversationId(conversation.id);

    // Convert to simple format and limit results
    return messages
      .slice(-limit) // Get last N messages
      .map((msg) => ({
        role: msg.role,
        content: msg.content,
      }));
  } catch (error) {
    console.error("Error getting conversation history:", error);
    return [];
  }
}

/**
 * Clear conversation state (useful for cleanup or reset)
 * @param sessionId - Unique session identifier
 */
export async function clearConversationState(
  sessionId: string
): Promise<boolean> {
  try {
    return await ConversationModel.delete(sessionId);
  } catch (error) {
    console.error("Error clearing conversation state:", error);
    return false;
  }
}

/**
 * Get all active session IDs (useful for monitoring)
 * @returns Array of active session IDs
 */
export async function getActiveSessionIds(): Promise<string[]> {
  try {
    const conversations = await ConversationModel.getAll();
    return conversations.map((conv) => conv.session_id);
  } catch (error) {
    console.error("Error getting active session IDs:", error);
    return [];
  }
}

/**
 * Get count of active conversations
 * @returns Number of active conversations
 */
export async function getActiveConversationCount(): Promise<number> {
  try {
    return await ConversationModel.getCount();
  } catch (error) {
    console.error("Error getting conversation count:", error);
    return 0;
  }
}

/**
 * Add message to conversation history
 * Creates conversation if it doesn't exist
 * @param sessionId - Session ID
 * @param role - Message role (user or model)
 * @param content - Message content
 */
export async function addMessageToConversation(
  sessionId: string,
  role: "user" | "model",
  content: string
): Promise<void> {
  try {
    let conversation = await ConversationModel.findBySessionId(sessionId);

    // Create conversation if it doesn't exist
    if (!conversation) {
      conversation = await ConversationModel.create(sessionId);
    }

    await MessageModel.create(conversation.id, role, content);
  } catch (error) {
    console.error("Error adding message to conversation:", error);
    throw error;
  }
}

/**
 * Export all state management functions as a single object
 * for easier importing in other modules
 */
export const stateManager = {
  loadConversationState,
  updateConversationTimestamp,
  getConversationHistory,
  clearConversationState,
  getActiveSessionIds,
  getActiveConversationCount,
  addMessageToConversation,
};
