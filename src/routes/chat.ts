import { Router, Request, Response } from "express";
import { z } from "zod";
import { stateManager } from "../core/stateManager";
import { generateGuidedResponse } from "../core/llmClient";
import {
  getConversationState,
  updateConversationState,
  identifyProblemType,
  extractSelectedOption,
  shouldMoveToNextStage,
  GuidedResponse,
} from "../core/guidedConversation";
import { knowledgeBase } from '../core/knowledge'; 
import { ChatResponse } from "../types";

const router = Router();

const chatRequestSchema = z.object({
  message: z.string().min(1).max(1000),
  sessionId: z.string().optional(),
});

async function handleGuidedConversation(
  sessionId: string,
  userMessage: string
): Promise<GuidedResponse | undefined> {
  const currentState = getConversationState(sessionId);

  console.log(
    `Guided conversation - Session: ${sessionId}, Current Stage: ${currentState.stage}`
  );

  switch (currentState.stage) {
    case "CONFIRMATION": {
      const problemTypeKey = identifyProblemType(userMessage);
      
      // MUDANÇA 2: Busque o nome amigável da categoria na knowledgeBase
      const problemTypeDisplayName = knowledgeBase[problemTypeKey]?.displayName || "seu problema";

      // MUDANÇA 3: Passe o nome amigável para o contexto do prompt
      const response = await generateGuidedResponse(
        currentState.stage,
        userMessage,
        { problemTypeDisplayName } // Passa o nome para a persona usar
      );

      updateConversationState(sessionId, {
        stage: "OPTIONS",
        problemType: problemTypeKey, // Salva a chave interna
        context: { problemTypeKey, problemTypeDisplayName }, // Salva ambos no contexto
      });

      return {
        message: response,
        stage: "OPTIONS",
        needsUserInput: true,
        context: { problemTypeKey, problemTypeDisplayName },
      };
    }

    case "OPTIONS": {
        const selectedOption = extractSelectedOption(userMessage);

        if (!selectedOption) {
            // ... (código para repetir as opções, se necessário)
            // Para simplificar, vamos assumir que ele sempre escolhe uma opção válida
        }

        // MUDANÇA 4: Busque a descrição do método escolhido na knowledgeBase
        const problemTypeKey = currentState.problemType!;
        const method = knowledgeBase[problemTypeKey]?.extrajudicial.find((m:any) => m.name.toLowerCase() === selectedOption!.toLowerCase());
        const methodDescription = method?.description || "Uma forma de resolver seu problema.";

        const response = await generateGuidedResponse(
            "DETAILS",
            selectedOption!,
            { ...currentState.context, selectedOption, methodDescription } // Passa a descrição para o prompt
        );

        updateConversationState(sessionId, {
            stage: "DETAILS",
            selectedOption:  selectedOption || undefined,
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

            // MUDANÇA 5: Busque o plano de ação da knowledgeBase
            const problemTypeKey = currentState.problemType!;
            const selectedOption = currentState.selectedOption!;
            const method = knowledgeBase[problemTypeKey]?.extrajudicial.find((m:any) => m.name.toLowerCase() === selectedOption.toLowerCase());
            const actionPlan = method?.nextSteps || [];

            const response = await generateGuidedResponse(
                "ACTION_PLAN",
                userMessage,
                { ...currentState.context, actionPlan } // Passa o plano de ação para o prompt
            );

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
           // ... (código para quando o usuário tem mais perguntas)
        }
    } case "ACTION_PLAN": {
      // Conversation finished - return final message
      return {
        message: "Ótimo! Se precisar de mais ajuda, pode começar uma nova conversa.",
        stage: "ACTION_PLAN",
        needsUserInput: false,
        context: currentState.context,
      };
    }

    default: {
      // Invalid state, restart
      updateConversationState(sessionId, {
        stage: "CONFIRMATION",
        context: {},
      });

      const response = await generateGuidedResponse(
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

    // O restante da função continua igual
    // ...
  }
}


/**
 * POST / - Guided conversation endpoint for legal problem resolution
 * This endpoint ONLY uses guided mode to help users solve legal problems extrajudicially
 */
router.post("/", async (req: Request, res: Response) => {
  try {
    const {
      message,
      sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    } = chatRequestSchema.parse(req.body);

    console.log(`Guided chat - Session: ${sessionId}, Message: ${message}`);

    // Use guided conversation system
    const response = await handleGuidedConversation(sessionId, message);

    // Save user message and assistant response to database
    await stateManager.addMessageToConversation(sessionId, "user", message);
    await stateManager.addMessageToConversation(
      sessionId,
      "model",
      response!.message
    );

    res.json({
      success: true,
      sessionId, // Return sessionId so client can continue conversation
      response: response!.message,
      stage: response!.stage,
      needsUserInput: response!.needsUserInput,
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
    const history = await stateManager.getConversationHistory(sessionId);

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

export default router;
