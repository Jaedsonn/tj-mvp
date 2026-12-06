import { z } from "zod";
import { INITIAL_STATE, STAGES, type ChatMessage, type ConversationState, type Role } from "../domain/types.js";

export interface ConversationRecord {
  id: string;
  sessionId: string;
  state: ConversationState;
  /** Versão para lock otimista: impede duas requisições simultâneas de corromper o estado. */
  version: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface NewMessage {
  role: Role;
  content: string;
}

export interface ConversationRepository {
  findBySessionId(sessionId: string): Promise<ConversationRecord | null>;
  getOrCreate(sessionId: string): Promise<ConversationRecord>;
  /** Grava estado + mensagens atomicamente. Lança ConcurrencyError se a versão mudou. */
  saveTurn(record: ConversationRecord, state: ConversationState, messages: NewMessage[]): Promise<ConversationRecord>;
  /** Últimas `limit` mensagens, em ordem cronológica. */
  getMessages(conversationId: string, limit?: number): Promise<ChatMessage[]>;
  countMessages(conversationId: string): Promise<number>;
  resetState(sessionId: string): Promise<ConversationRecord | null>;
  delete(sessionId: string): Promise<boolean>;
  ping(): Promise<boolean>;
}

const collectedDataSchema = z
  .object({
    problemType: z.string().optional(),
    selectedOption: z.string().optional(),
    awaitingCategoryChoice: z.boolean().optional(),
  })
  .catch({});

/** Valida o que vem do banco: dados corrompidos/antigos voltam ao estado inicial em vez de quebrar. */
export function parseState(currentNode: unknown, collectedData: unknown): ConversationState {
  const stage = STAGES.find((s) => s === currentNode);
  if (!stage) return structuredClone(INITIAL_STATE);
  return { stage, data: collectedDataSchema.parse(collectedData ?? {}) };
}
