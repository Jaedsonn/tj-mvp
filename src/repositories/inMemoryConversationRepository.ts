import { randomUUID } from "node:crypto";
import { INITIAL_STATE, type ChatMessage, type ConversationState } from "../domain/types.js";
import { ConcurrencyError } from "../lib/errors.js";
import type { ConversationRecord, ConversationRepository, NewMessage } from "./conversationRepository.js";

/** Implementação em memória: usada nos testes e com STORAGE=memory em desenvolvimento. */
export class InMemoryConversationRepository implements ConversationRepository {
  private readonly conversations = new Map<string, ConversationRecord>();
  private readonly messages = new Map<string, ChatMessage[]>();

  async findBySessionId(sessionId: string) {
    const record = this.conversations.get(sessionId);
    return record ? structuredClone(record) : null;
  }

  async getOrCreate(sessionId: string) {
    let record = this.conversations.get(sessionId);
    if (!record) {
      const now = new Date();
      record = {
        id: randomUUID(),
        sessionId,
        state: structuredClone(INITIAL_STATE),
        version: 0,
        createdAt: now,
        updatedAt: now,
      };
      this.conversations.set(sessionId, record);
      this.messages.set(record.id, []);
    }
    return structuredClone(record);
  }

  async saveTurn(record: ConversationRecord, state: ConversationState, messages: NewMessage[]) {
    const current = this.conversations.get(record.sessionId);
    if (!current || current.version !== record.version) throw new ConcurrencyError();

    const updated: ConversationRecord = {
      ...current,
      state: structuredClone(state),
      version: current.version + 1,
      updatedAt: new Date(),
    };
    this.conversations.set(record.sessionId, updated);
    this.messages.get(record.id)!.push(...messages.map((m) => ({ ...m, createdAt: new Date() })));
    return structuredClone(updated);
  }

  async getMessages(conversationId: string, limit = 100) {
    return structuredClone((this.messages.get(conversationId) ?? []).slice(-limit));
  }

  async countMessages(conversationId: string) {
    return this.messages.get(conversationId)?.length ?? 0;
  }

  async resetState(sessionId: string) {
    const current = this.conversations.get(sessionId);
    if (!current) return null;
    const updated = { ...current, state: structuredClone(INITIAL_STATE), version: current.version + 1, updatedAt: new Date() };
    this.conversations.set(sessionId, updated);
    return structuredClone(updated);
  }

  async delete(sessionId: string) {
    const current = this.conversations.get(sessionId);
    if (!current) return false;
    this.conversations.delete(sessionId);
    this.messages.delete(current.id);
    return true;
  }

  async ping() {
    return true;
  }
}
