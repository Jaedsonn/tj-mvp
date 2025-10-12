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
import { ChatResponse } from "../types";

const router = Router();

const chatRequestSchema = z.object({
  message: z.string().min(1).max(1000),
  sessionId: z.string().optional(),
});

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
      const problemType = identifyProblemType(userMessage);
      console.log(
        `[TypeIdentifier] Problema classificado como: ${problemType}`
      );

      const responses = await generateGuidedResponse(
        "CONFIRMATION",
        userMessage,
        { problemType }
      );

      updateConversationState(sessionId, {
        stage: "OPTIONS",
        problemType,
        context: { problemType },
      });

      return {
        messages: responses,
        stage: "OPTIONS",
        needsUserInput: true,
        context: { problemType },
      };
    }

    case "OPTIONS": {
      const selectedOption = extractSelectedOption(
        userMessage,
        currentState.problemType
      );

      if (!selectedOption) {
        const responses = await generateGuidedResponse(
          "OPTIONS",
          userMessage,
          currentState.context || {}
        );

        return {
          messages: responses,
          stage: "OPTIONS",
          needsUserInput: true,
          context: currentState.context,
        };
      }

      const responses = await generateGuidedResponse(
        "DETAILS",
        selectedOption,
        { ...currentState.context, selectedOption }
      );

      updateConversationState(sessionId, {
        stage: "DETAILS",
        selectedOption,
        context: { ...currentState.context, selectedOption },
      });

      return {
        messages: responses,
        stage: "DETAILS",
        needsUserInput: true,
        context: { ...currentState.context, selectedOption },
      };
    }

    case "DETAILS": {
      if (shouldMoveToNextStage("DETAILS", userMessage)) {
        const responses = await generateGuidedResponse(
          "ACTION_PLAN",
          userMessage,
          currentState.context || {}
        );

        updateConversationState(sessionId, {
          stage: "ACTION_PLAN",
          context: currentState.context,
        });

        return {
          messages: responses,
          stage: "ACTION_PLAN",
          needsUserInput: false,
          context: currentState.context,
        };
      } else {
        const responses = await generateGuidedResponse(
          "DETAILS",
          userMessage,
          currentState.context || {}
        );

        return {
          messages: responses,
          stage: "DETAILS",
          needsUserInput: true,
          context: currentState.context,
        };
      }
    }

    case "ACTION_PLAN": {
      return {
        messages: [
          "Ótimo! Se precisar de mais ajuda, pode começar uma nova conversa.",
        ],
        stage: "ACTION_PLAN",
        needsUserInput: false,
        context: currentState.context,
      };
    }

    default: {
      updateConversationState(sessionId, {
        stage: "CONFIRMATION",
        context: {},
      });

      const responses = await generateGuidedResponse(
        "CONFIRMATION",
        userMessage,
        {}
      );

      return {
        messages: responses,
        stage: "CONFIRMATION",
        needsUserInput: true,
        context: {},
      };
    }
  }
}

router.post("/", async (req: Request, res: Response) => {
  try {
    const {
      message,
      sessionId = `session_${Date.now()}_${Math.random()
        .toString(36)
        .substr(2, 9)}`,
    } = chatRequestSchema.parse(req.body);

    console.log(`Guided chat - Session: ${sessionId}, Message: ${message}`);

    const response = await handleGuidedConversation(sessionId, message);

    await stateManager.addMessageToConversation(sessionId, "user", message);

    for (const msg of response.messages) {
      await stateManager.addMessageToConversation(sessionId, "model", msg);
    }

    res.json({
      success: true,
      sessionId,
      messages: response.messages,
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
});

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

router.post("/reset/:sessionId", async (req: Request, res: Response) => {
  try {
    const { sessionId } = req.params;

    console.log(`Resetting guided conversation for session: ${sessionId}`);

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
