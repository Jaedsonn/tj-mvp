import type { Server } from "node:http";
import { env } from "./config/env.js";
import { runMigrations } from "./db/migrate.js";
import { createPool } from "./db/pool.js";
import { createApp } from "./http/app.js";
import { logger } from "./lib/logger.js";
import { createHybridClassifier } from "./llm/llmClassifier.js";
import { GeminiClient, UnavailableLlmClient, type LlmClient } from "./llm/llmClient.js";
import type { ConversationRepository } from "./repositories/conversationRepository.js";
import { InMemoryConversationRepository } from "./repositories/inMemoryConversationRepository.js";
import { PostgresConversationRepository } from "./repositories/postgresConversationRepository.js";
import { ChatService } from "./services/chatService.js";

/** Composition root: o único lugar que conhece as implementações concretas. */
async function main() {
  const shutdownTasks: Array<() => Promise<void>> = [];

  let repository: ConversationRepository;
  if (env.STORAGE === "memory") {
    logger.warn("STORAGE=memory: as conversas serão perdidas ao reiniciar o servidor");
    repository = new InMemoryConversationRepository();
  } else {
    const pool = createPool(env);
    await runMigrations(pool);
    repository = new PostgresConversationRepository(pool);
    shutdownTasks.push(() => pool.end());
  }

  const llm: LlmClient = env.GOOGLE_API_KEY
    ? new GeminiClient(env.GOOGLE_API_KEY, env.GEMINI_MODEL, env.LLM_TIMEOUT_MS)
    : new UnavailableLlmClient();
  if (!llm.available) {
    logger.warn("GOOGLE_API_KEY ausente: modo guiado usará textos-modelo e o modo geral ficará indisponível");
  }

  const chatService = new ChatService(repository, llm, createHybridClassifier(llm, logger), logger);
  const app = createApp({ env, logger, chatService });

  const server: Server = app.listen(env.PORT, () => {
    logger.info({ port: env.PORT, env: env.NODE_ENV, llm: llm.available, storage: env.STORAGE }, "Servidor iniciado");
  });

  // Um único handler de desligamento. Antes havia handlers duplicados em dois
  // arquivos, e pool.end() era chamado duas vezes (gerando erro no shutdown).
  let shuttingDown = false;
  const shutdown = async (signal: string) => {
    if (shuttingDown) return;
    shuttingDown = true;
    logger.info({ signal }, "Desligando graciosamente...");
    const forceExit = setTimeout(() => process.exit(1), 10_000).unref();
    server.close(async () => {
      for (const task of shutdownTasks) await task().catch((err) => logger.error({ err }, "Erro no shutdown"));
      clearTimeout(forceExit);
      process.exit(0);
    });
  };
  process.on("SIGTERM", () => void shutdown("SIGTERM"));
  process.on("SIGINT", () => void shutdown("SIGINT"));
}

process.on("unhandledRejection", (reason) => {
  logger.error({ err: reason }, "Unhandled rejection");
});

main().catch((err) => {
  logger.fatal({ err }, "Falha ao iniciar o servidor");
  process.exit(1);
});
