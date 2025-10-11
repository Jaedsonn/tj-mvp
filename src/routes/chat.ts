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

import { geminiClient as llmClient } from "../core/llmClient";
import { stateManager } from "../core/stateManager";
import {
  getConversationState,
  updateConversationState,
  identifyProblemType,
  extractSelectedOption,
  shouldMoveToNextStage,
  GuidedResponse,
} from "../core/guidedConversation";

const chatRequestSchema = z.object({
  message: z.string().min(1).max(1000),
  sessionId: z.string().optional(),
});

export async function chat(req: Request, res: Response) {
  try {
    const {
      message,
      sessionId = `session_${Date.now()}`,
    } = chatRequestSchema.parse(req.body);

    console.log(
      `Chat request - Session: ${sessionId}, Message: ${message}, Guided`
    );

      // Usar sistema de conversa guiada
      const response = await handleGuidedConversation(sessionId, message);

      // Salvar mensagem do usuário e resposta no histórico
      await stateManager.addMessageToConversation(sessionId, "user", message);
      await stateManager.addMessageToConversation(
        sessionId,
        "assistant",
        response.message
      );

      res.json({
        success: true,
        sessionId,
        response: response.message,
        stage: response.stage,
        needsUserInput: response.needsUserInput,
        timestamp: new Date().toISOString(),
      });
  } catch (error) {
    console.error("Chat error:", error);

    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        error: "Invalid request format",
        details: error.errors,
      });
    }

    res.status(500).json({
      success: false,
      error: "Internal server error",
    });
  }
}

async function handleGuidedConversation(
  sessionId: string,
  userMessage: string
): Promise<GuidedResponse> {
  const currentState = getConversationState(sessionId);

  console.log(
    `Guided conversation - Session: ${sessionId}, Current Stage: ${currentState.stage}`
  );

  switch (currentState.stage) {
    case "CONFIRMATION": {
      // Identificar tipo de problema
      const problemType = identifyProblemType(userMessage);

      // Gerar resposta de confirmação
      const response = await llmClient.generateGuidedResponse(
        currentState.stage,
        userMessage,
        { problemType }
      );

      // Atualizar estado para próximo estágio
      updateConversationState(sessionId, {
        stage: "OPTIONS",
        problemType,
        context: { problemType },
      });

      return {
        message: response,
        stage: "OPTIONS",
        needsUserInput: true,
        context: { problemType },
      };
    }

    case "OPTIONS": {
      const selectedOption = extractSelectedOption(userMessage);

      if (!selectedOption) {
        // Usuário não selecionou uma opção válida, repetir opções
        const response = await llmClient.generateGuidedResponse(
          "OPTIONS",
          userMessage,
          currentState.context || {}
        );

        return {
          message: response,
          stage: "OPTIONS",
          needsUserInput: true,
          context: currentState.context,
        };
      }

      // Gerar resposta de detalhes sobre a opção selecionada
      const response = await llmClient.generateGuidedResponse(
        "DETAILS",
        selectedOption,
        { ...currentState.context, selectedOption }
      );

      // Atualizar estado
      updateConversationState(sessionId, {
        stage: "DETAILS",
        selectedOption,
        context: { ...currentState.context, selectedOption },
      });

      return {
        message: response,
        stage: "DETAILS",
        needsUserInput: true,
        context: { ...currentState.context, selectedOption },
      };
    }

    case "DETAILS": {
      if (shouldMoveToNextStage("DETAILS", userMessage)) {
        // Gerar plano de ação
        const response = await llmClient.generateGuidedResponse(
          "ACTION_PLAN",
          userMessage,
          currentState.context || {}
        );

        // Atualizar estado para finalizar
        updateConversationState(sessionId, {
          stage: "ACTION_PLAN",
          context: currentState.context,
        });

        return {
          message: response,
          stage: "ACTION_PLAN",
          needsUserInput: false,
          context: currentState.context,
        };
      } else {
        // Usuário quer mais detalhes ou tem dúvidas
        const response = await llmClient.generateGuidedResponse(
          "DETAILS",
          userMessage,
          currentState.context || {}
        );

        return {
          message: response,
          stage: "DETAILS",
          needsUserInput: true,
          context: currentState.context,
        };
      }
    }

    case "ACTION_PLAN": {
      // Conversa finalizada, mas usuário ainda pode fazer perguntas
      const response = await llmClient.generateResponse(
        userMessage,
        await stateManager.getConversationHistory(sessionId)
      );

      return {
        message: response,
        stage: "ACTION_PLAN",
        needsUserInput: false,
        context: currentState.context,
      };
    }

    default: {
      // Estado inválido, reiniciar
      updateConversationState(sessionId, {
        stage: "CONFIRMATION",
        context: {},
      });

      const response = await llmClient.generateGuidedResponse(
        "CONFIRMATION",
        userMessage,
        {}
      );

      return {
        message: response,
        stage: "CONFIRMATION",
        needsUserInput: true,
        context: {},
      };
    }
  }
}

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

    console.log(`Getting history for session: ${sessionId}`);

    const history = await stateManager.getConversationHistory(sessionId);
    const state = getConversationState(sessionId);

    res.json({
      success: true,
      sessionId,
      history,
      messageCount: history.length,
      currentStage: state.stage,
      context: state.context,
    });
  } catch (error) {
    console.error("Get history error:", error);
    res.status(500).json({
      success: false,
      error: "Failed to retrieve conversation history",
    });
  }
});

/**
 * POST /reset/:sessionId - Reset guided conversation
 */
router.post("/reset/:sessionId", async (req: Request, res: Response) => {
  try {
    const { sessionId } = req.params;

    console.log(`Resetting guided conversation for session: ${sessionId}`);

    // Resetar o estado da conversa guiada
    updateConversationState(sessionId, {
      stage: "CONFIRMATION",
      problemType: undefined,
      selectedOption: undefined,
      selectedMethod: undefined,
      context: {},
    });

    res.json({
      success: true,
      message: "Conversa guiada resetada com sucesso",
      sessionId,
      newStage: "CONFIRMATION",
    });
  } catch (error) {
    console.error("Reset conversation error:", error);
    res.status(500).json({
      success: false,
      error: "Failed to reset guided conversation",
    });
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
