import pino from "pino";
import { env } from "../config/env.js";

/**
 * Logger estruturado (JSON em produção, legível em desenvolvimento).
 * Conteúdo de mensagens dos usuários NUNCA é logado: são relatos jurídicos
 * pessoais e se enquadram como dados sensíveis (LGPD).
 */
export const logger = pino({
  level: env.LOG_LEVEL,
  base: { service: "tj-mvp-chat" },
  redact: ["req.headers.authorization", "req.headers.cookie"],
  ...(env.NODE_ENV === "development"
    ? { transport: { target: "pino-pretty", options: { colorize: true } } }
    : {}),
});

export type Logger = typeof logger;
