import cors from "cors";
import express from "express";
import { rateLimit } from "express-rate-limit";
import helmet from "helmet";
import type { Env } from "../config/env.js";
import type { Logger } from "../lib/logger.js";
import type { ChatService } from "../services/chatService.js";
import { chatRoutes } from "./chatRoutes.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { requestContext } from "./middleware/requestContext.js";

const VERSION = "2.0.0";

export interface AppDeps {
  env: Env;
  logger: Logger;
  chatService: ChatService;
}

/** Fábrica do app (sem `listen`): permite testar com supertest e dependências falsas. */
export function createApp({ env, logger, chatService }: AppDeps) {
  const app = express();

  app.disable("x-powered-by");
  app.set("trust proxy", env.TRUST_PROXY);
  app.use(helmet());
  app.use(
    cors({
      origin: env.CORS_ORIGIN === "*" ? "*" : env.CORS_ORIGIN.split(",").map((o) => o.trim()),
      methods: ["GET", "POST", "DELETE", "OPTIONS"],
    }),
  );
  app.use(requestContext(logger));
  app.use(express.json({ limit: "16kb" }));

  app.get("/health", (_req, res) => {
    res.json({ status: "OK", version: VERSION, environment: env.NODE_ENV, timestamp: new Date().toISOString() });
  });

  // Readiness: verifica dependências (útil para Docker/Kubernetes).
  app.get("/health/ready", async (_req, res) => {
    const database = await chatService.ping();
    res.status(database ? 200 : 503).json({
      status: database ? "OK" : "UNAVAILABLE",
      checks: { database: database ? "up" : "down", llm: chatService.llmAvailable ? "configured" : "not_configured" },
    });
  });

  app.get("/", (_req, res) => {
    res.json({
      message: "TJ MVP Chat: API de orientação jurídica guiada",
      version: VERSION,
      endpoints: [
        "GET  /health",
        "GET  /health/ready",
        "POST /api/chat",
        "GET  /api/chat/history/:sessionId",
        "GET  /api/chat/status/:sessionId",
        "POST /api/chat/reset/:sessionId",
        "DELETE /api/chat/:sessionId",
      ],
    });
  });

  // Bug antigo: o limiter era criado e exportado, mas nunca registrado com app.use.
  app.use(
    "/api",
    rateLimit({
      windowMs: env.RATE_LIMIT_WINDOW_MS,
      limit: env.RATE_LIMIT_MAX,
      standardHeaders: "draft-8",
      legacyHeaders: false,
      handler: (_req, res) => {
        res.status(429).json({
          success: false,
          error: { code: "RATE_LIMITED", message: "Muitas requisições. Tente novamente em alguns minutos." },
        });
      },
    }),
  );
  app.use("/api/chat", chatRoutes(chatService));

  app.use((req, res) => {
    res.status(404).json({
      success: false,
      error: { code: "NOT_FOUND", message: `A rota ${req.method} ${req.originalUrl} não existe` },
    });
  });

  app.use(errorHandler(logger, env.NODE_ENV === "development"));
  return app;
}
