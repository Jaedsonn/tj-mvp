import { randomUUID } from "node:crypto";
import { Router } from "express";
import { INITIAL_STATE } from "../domain/types.js";
import type { ChatService } from "../services/chatService.js";
import { chatRequestSchema, historyQuerySchema, sessionParamsSchema } from "./schemas.js";

// Express 5 encaminha erros de handlers async para o errorHandler automaticamente,
// então não precisamos de try/catch repetido em cada rota.
export function chatRoutes(chat: ChatService): Router {
  const router = Router();

  router.post("/", async (req, res) => {
    const input = chatRequestSchema.parse(req.body ?? {});
    const sessionId = input.sessionId ?? `session_${randomUUID()}`;

    const turn = await chat.sendMessage({ sessionId, message: input.message, useGuidedMode: input.useGuidedMode });

    res.json({
      success: true,
      ...turn,
      // `response` mantém compatibilidade com o formato documentado no README antigo.
      response: turn.messages.join("\n\n"),
      timestamp: new Date().toISOString(),
    });
  });

  router.get("/history/:sessionId", async (req, res) => {
    const { sessionId } = sessionParamsSchema.parse(req.params);
    const { limit } = historyQuerySchema.parse(req.query);
    const { conversation, history, messageCount } = await chat.getHistory(sessionId, limit);

    res.json({
      success: true,
      sessionId,
      history: history.map((m) => ({ role: m.role, content: m.content, createdAt: m.createdAt })),
      messageCount,
      currentStage: conversation.state.stage,
      context: conversation.state.data,
    });
  });

  router.get("/status/:sessionId", async (req, res) => {
    const { sessionId } = sessionParamsSchema.parse(req.params);
    const status = await chat.getStatus(sessionId);

    res.json({
      success: true,
      sessionId,
      isActive: status !== null && status.messageCount > 0,
      messageCount: status?.messageCount ?? 0,
      currentStage: status?.conversation.state.stage ?? INITIAL_STATE.stage,
      context: status?.conversation.state.data ?? {},
      // Antes retornava sempre `new Date()`: agora é a última atividade real.
      lastActivity: status?.conversation.updatedAt.toISOString() ?? null,
    });
  });

  router.post("/reset/:sessionId", async (req, res) => {
    const { sessionId } = sessionParamsSchema.parse(req.params);
    const conversation = await chat.reset(sessionId);

    res.json({
      success: true,
      message: "Conversa guiada resetada com sucesso",
      sessionId,
      newStage: conversation.state.stage,
    });
  });

  // Direito de exclusão de dados pessoais (LGPD, art. 18).
  router.delete("/:sessionId", async (req, res) => {
    const { sessionId } = sessionParamsSchema.parse(req.params);
    await chat.delete(sessionId);
    res.status(204).end();
  });

  return router;
}
