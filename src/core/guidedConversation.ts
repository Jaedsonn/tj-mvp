import {
  identifyProblemCategory,
  getOptionsForCategory,
  getOptionDetails,
  ProblemCategory,
} from "./knowledgeBase";

export interface GuidedConversationState {
  sessionId: string;
  stage: "CONFIRMATION" | "OPTIONS" | "DETAILS" | "ACTION_PLAN";
  problemType?: string;
  selectedOption?: string;
  selectedMethod?: string;
  context?: Record<string, any>;
}

export interface GuidedResponse {
  messages: string[];
  stage: "CONFIRMATION" | "OPTIONS" | "DETAILS" | "ACTION_PLAN";
  needsUserInput: boolean;
  context?: Record<string, any>;
}

const conversationStates = new Map<string, GuidedConversationState>();

export function getConversationState(
  sessionId: string
): GuidedConversationState {
  return (
    conversationStates.get(sessionId) || {
      sessionId,
      stage: "CONFIRMATION",
      context: {},
    }
  );
}

export function updateConversationState(
  sessionId: string,
  updates: Partial<GuidedConversationState>
): void {
  const currentState = getConversationState(sessionId);
  const newState = { ...currentState, ...updates };
  conversationStates.set(sessionId, newState);
}

export function identifyProblemType(message: string): string {
  const category = identifyProblemCategory(message);
  return category.id;
}

export function extractSelectedOption(
  message: string,
  categoryId?: string
): string | null {
  const messageNormalized = message.toLowerCase();

  const numberMatch = message.match(/(\d+)/);
  if (numberMatch && categoryId) {
    const number = parseInt(numberMatch[1]);
    const options = getOptionsForCategory(categoryId);
    return options[number - 1]?.name || null;
  }

  if (
    messageNormalized.includes("negociar") ||
    messageNormalized.includes("negociação") ||
    messageNormalized.includes("direta") ||
    messageNormalized.includes("acordo amigável") ||
    messageNormalized.includes("amigável")
  ) {
    return "Acordo Extrajudicial (Amigável)";
  }
  if (
    messageNormalized.includes("consumidor") ||
    messageNormalized.includes("gov")
  ) {
    return "Consumidor.gov.br";
  }
  if (messageNormalized.includes("procon")) {
    return "PROCON";
  }
  if (
    messageNormalized.includes("defensoria") ||
    messageNormalized.includes("gratuito")
  ) {
    return "Defensoria Pública";
  }
  if (
    messageNormalized.includes("notificação") ||
    messageNormalized.includes("notificar") ||
    messageNormalized.includes("cartório")
  ) {
    return "Notificação Extrajudicial";
  }
  if (
    messageNormalized.includes("cejusc") ||
    messageNormalized.includes("conciliação")
  ) {
    return "CEJUSCs";
  }
  if (messageNormalized.includes("sindicato")) {
    return "Sindicatos Trabalhistas";
  }

  return null;
}

export function shouldMoveToNextStage(
  currentStage: string,
  userMessage: string
): boolean {
  const messageNormalized = userMessage.toLowerCase();

  switch (currentStage) {
    case "CONFIRMATION":
      return true;

    case "OPTIONS":
      return extractSelectedOption(userMessage) !== null;

    case "DETAILS":
      return (
        messageNormalized.includes("sim") ||
        messageNormalized.includes("faz sentido") ||
        messageNormalized.includes("parece bom") ||
        messageNormalized.includes("vamos") ||
        messageNormalized.includes("ok") ||
        messageNormalized.includes("certo")
      );

    case "ACTION_PLAN":
      return false;

    default:
      return false;
  }
}
