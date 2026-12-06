import pino from "pino";
import { classifyByKeywords } from "../src/domain/classifier.js";
import { loadEnv } from "../src/config/env.js";
import { createApp } from "../src/http/app.js";
import type { GenerateRequest, LlmClient } from "../src/llm/llmClient.js";
import { InMemoryConversationRepository } from "../src/repositories/inMemoryConversationRepository.js";
import { ChatService } from "../src/services/chatService.js";

export const silentLogger = pino({ level: "silent" });

export class FakeLlm implements LlmClient {
  available = true;
  calls: GenerateRequest[] = [];
  fail = false;
  async generate(req: GenerateRequest) {
    this.calls.push(req);
    if (this.fail) throw new Error("boom");
    return "[LLM]";
  }
}

export const keywordClassifier = async (m: string) => classifyByKeywords(m)?.category.id ?? null;

export function buildTestApp(overrides: Partial<Record<string, string>> = {}) {
  const env = loadEnv({ NODE_ENV: "test", RATE_LIMIT_MAX: "1000", ...overrides });
  const llm = new FakeLlm();
  const repo = new InMemoryConversationRepository();
  const chatService = new ChatService(repo, llm, keywordClassifier, silentLogger);
  const app = createApp({ env, logger: silentLogger, chatService });
  return { app, llm, repo };
}
