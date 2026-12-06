import type { CategoryClassifier } from "../domain/classifier.js";
import { advance, type ReplyPart } from "../domain/guidedFlow.js";
import { GENERAL_SYSTEM_INSTRUCTION, GUIDED_SYSTEM_INSTRUCTION } from "../domain/prompts.js";
import type { ChatMessage, CollectedData, ConversationState, Stage } from "../domain/types.js";
import { NotFoundError } from "../lib/errors.js";
import type { Logger } from "../lib/logger.js";
import type { LlmClient } from "../llm/llmClient.js";
import type { ConversationRepository } from "../repositories/conversationRepository.js";

/** Quantas mensagens anteriores vão como contexto para o modo de chat geral. */
const GENERAL_HISTORY_LIMIT = 20;

export interface SendMessageInput {
  sessionId: string;
  message: string;
  useGuidedMode: boolean;
}

export interface ChatTurnResult {
  sessionId: string;
  mode: "guided" | "general";
  messages: string[];
  stage: Stage;
  needsUserInput: boolean;
  context: CollectedData;
  /** true quando alguma parte da resposta usou texto de reserva porque o LLM falhou. */
  degraded: boolean;
}

/**
 * O Gemini exige que o histórico comece com "user" e alterne papéis.
 * O modo guiado grava várias mensagens "model" seguidas, então juntamos.
 */
export function toAlternatingHistory(messages: ChatMessage[]): ChatMessage[] {
  const merged: ChatMessage[] = [];
  for (const msg of messages) {
    const last = merged.at(-1);
    if (last && last.role === msg.role) last.content += `\n\n${msg.content}`;
    else merged.push({ role: msg.role, content: msg.content });
  }
  while (merged[0]?.role === "model") merged.shift();
  return merged;
}

export class ChatService {
  constructor(
    private readonly repo: ConversationRepository,
    private readonly llm: LlmClient,
    private readonly classify: CategoryClassifier,
    private readonly logger: Logger,
  ) {}

  get llmAvailable(): boolean {
    return this.llm.available;
  }

  async sendMessage({ sessionId, message, useGuidedMode }: SendMessageInput): Promise<ChatTurnResult> {
    const conversation = await this.repo.getOrCreate(sessionId);

    let replies: string[];
    let nextState: ConversationState = conversation.state;
    let needsUserInput = true;
    let degraded = false;

    if (useGuidedMode) {
      const flow = await advance(conversation.state, message, { classify: this.classify });
      const rendered = await this.render(flow.parts);
      replies = rendered.texts;
      degraded = rendered.degraded;
      nextState = flow.state;
      needsUserInput = flow.needsUserInput;
    } else {
      const history = await this.repo.getMessages(conversation.id, GENERAL_HISTORY_LIMIT);
      const reply = await this.llm.generate({
        systemInstruction: GENERAL_SYSTEM_INSTRUCTION,
        contents: toAlternatingHistory([...history, { role: "user", content: message }]),
        temperature: 0.5,
        maxOutputTokens: 1024,
      });
      replies = [reply];
    }

    // Estado e mensagens são gravados na mesma transação. Antes, o estado vivia
    // só num Map em memória (perdido a cada restart) e as mensagens eram salvas
    // uma a uma, podendo ficar pela metade em caso de erro.
    const saved = await this.repo.saveTurn(conversation, nextState, [
      { role: "user", content: message },
      ...replies.map((content) => ({ role: "model" as const, content })),
    ]);

    this.logger.info(
      { sessionId, mode: useGuidedMode ? "guided" : "general", from: conversation.state.stage, to: saved.state.stage, degraded },
      "Turno de conversa processado",
    );

    return {
      sessionId,
      mode: useGuidedMode ? "guided" : "general",
      messages: replies,
      stage: saved.state.stage,
      needsUserInput,
      context: saved.state.data,
      degraded,
    };
  }

  /** Executa as partes LLM em paralelo (antes eram sequenciais) com fallback individual. */
  private async render(parts: ReplyPart[]): Promise<{ texts: string[]; degraded: boolean }> {
    let degraded = false;
    const texts = await Promise.all(
      parts.map(async (part) => {
        if (part.kind === "text") return part.text;
        if (!this.llm.available) return part.fallback;
        try {
          return await this.llm.generate({
            systemInstruction: GUIDED_SYSTEM_INSTRUCTION,
            contents: part.prompt,
            temperature: 0.3,
            maxOutputTokens: 400,
          });
        } catch (err) {
          degraded = true;
          this.logger.warn({ err }, "LLM falhou; usando texto de reserva");
          return part.fallback;
        }
      }),
    );
    return { texts, degraded };
  }

  async getHistory(sessionId: string, limit: number) {
    const conversation = await this.repo.findBySessionId(sessionId);
    if (!conversation) throw new NotFoundError("Conversa não encontrada");

    const [history, messageCount] = await Promise.all([
      this.repo.getMessages(conversation.id, limit),
      this.repo.countMessages(conversation.id),
    ]);
    return { conversation, history, messageCount };
  }

  async getStatus(sessionId: string) {
    const conversation = await this.repo.findBySessionId(sessionId);
    if (!conversation) return null;
    const messageCount = await this.repo.countMessages(conversation.id);
    return { conversation, messageCount };
  }

  async reset(sessionId: string) {
    const conversation = await this.repo.resetState(sessionId);
    if (!conversation) throw new NotFoundError("Conversa não encontrada");
    return conversation;
  }

  async delete(sessionId: string) {
    const deleted = await this.repo.delete(sessionId);
    if (!deleted) throw new NotFoundError("Conversa não encontrada");
  }

  ping() {
    return this.repo.ping();
  }
}
