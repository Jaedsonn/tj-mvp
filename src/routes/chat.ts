import { Router, Request, Response } from "express";
import { z } from "zod";
import {
  addMessageToConversation,
  getConversationHistory,
  updateConversationTimestamp,
} from "../core/stateManager";
import { generateResponse, generateSingleResponse } from "../core/llmClient";
import { ChatRequest, ChatResponse } from "../types";

const router = Router();

const chatRequestSchema = z.object({
  sessionId: z.string().min(1, "Session ID é obrigatório"),
  message: z.string().min(1, "Mensagem é obrigatória"),
  useHistory: z.boolean().optional().default(true), // Whether to use conversation history
});

/**
 * POST / - General chat endpoint
 * Now handles any type of question using Gemini AI
 */
router.post("/", async (req: Request, res: Response) => {
  try {
    // Validate request body
    const validationResult = chatRequestSchema.safeParse(req.body);

    if (!validationResult.success) {
      return res.status(400).json({
        error: "Dados inválidos",
        details: validationResult.error.errors,
      });
    }

    const { sessionId, message, useHistory }: ChatRequest =
      validationResult.data;

    // Add user message to database
    await addMessageToConversation(sessionId, "user", message);

    let responseMessage: string;

    if (useHistory) {
      // Get conversation history for context
      const history = await getConversationHistory(sessionId, 20); // Last 20 messages

      // Generate response with context
      responseMessage = await generateResponse(message, history);
    } else {
      // Generate single response without history
      responseMessage = await generateSingleResponse(message);
    }

    // Add bot response to database
    await addMessageToConversation(sessionId, "model", responseMessage);

    // Update conversation timestamp
    await updateConversationTimestamp(sessionId);

    // Get updated message count
    const updatedHistory = await getConversationHistory(sessionId);

    // Prepare response
    const response: ChatResponse = {
      sessionId,
      message: responseMessage,
      messageCount: updatedHistory.length,
      timestamp: new Date().toISOString(),
    };

    res.json(response);
  } catch (error) {
    console.error("Erro no endpoint de chat:", error);
    res.status(500).json({
      error: "Erro interno do servidor",
      message: "Ocorreu um erro ao processar sua mensagem. Tente novamente.",
    });
  }
});

/**
 * GET /status/:sessionId - Get conversation status
 */
router.get("/status/:sessionId", async (req: Request, res: Response) => {
  try {
    const { sessionId } = req.params;

    if (!sessionId) {
      return res.status(400).json({ error: "Session ID é obrigatório" });
    }

    // Get conversation history and count
    const history = await getConversationHistory(sessionId);

    res.json({
      sessionId,
      messageCount: history.length,
      lastActivity: history.length > 0 ? new Date().toISOString() : null,
      isActive: history.length > 0,
    });
  } catch (error) {
    console.error("Erro ao obter status da conversa:", error);
    res.status(500).json({ error: "Erro interno do servidor" });
  }
});

/**
 * GET /history/:sessionId - Get conversation history
 */
router.get("/history/:sessionId", async (req: Request, res: Response) => {
  try {
    const { sessionId } = req.params;
    const { limit } = req.query;

    if (!sessionId) {
      return res.status(400).json({ error: "Session ID é obrigatório" });
    }

    const maxLimit = limit ? parseInt(limit as string, 10) : 50;
    const history = await getConversationHistory(sessionId, maxLimit);

    res.json({
      sessionId,
      history,
      count: history.length,
    });
  } catch (error) {
    console.error("Erro ao obter histórico da conversa:", error);
    res.status(500).json({ error: "Erro interno do servidor" });
  }
});

/**
 * Helper function to generate final recommendation
 */
async function generateRecommendation(
  collectedData: Record<string, any>
): Promise<string> {
  const { objetivo, orcamento, prazo } = collectedData;

  return `Com base na análise completa dos seus dados:

📋 **RESUMO DA DECISÃO:**
- Objetivo: ${objetivo}
- Orçamento: ${orcamento || "Flexível"}
- Prazo: ${prazo || "Sem pressa"}

🎯 **RECOMENDAÇÃO PRINCIPAL:**
Considerando suas restrições e objetivos, recomendo que você priorize soluções que ofereçam o melhor custo-benefício dentro do seu contexto.

📊 **PRÓXIMOS PASSOS SUGERIDOS:**
1. Valide se existem outras restrições não mencionadas
2. Pesquise opções específicas baseadas nos critérios identificados  
3. Compare pelo menos 3 alternativas antes de decidir
4. Considere impactos de longo prazo da decisão

Gostaria de explorar algum aspecto específico da recomendação?`;
}

/**
 * Helper function to update collected data based on current conversation node
 */
function updateCollectedData(
  currentData: Record<string, any>,
  message: string,
  currentNode: string
): Record<string, any> {
  const updatedData = { ...currentData };

  switch (currentNode) {
    case "coletando_objetivo":
      updatedData.objetivo = message;
      break;
    case "coletando_orcamento":
      updatedData.orcamento = message;
      break;
    case "coletando_prazo":
      updatedData.prazo = message;
      break;
    default:
      // For other nodes, don't update collected data
      break;
  }

  return updatedData;
}

export default router;
