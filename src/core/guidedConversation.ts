export interface GuidedConversationState {
  sessionId: string;
  stage: "CONFIRMATION" | "OPTIONS" | "DETAILS" | "ACTION_PLAN";
  problemType?: string;
  selectedOption?: string;
  selectedMethod?: string;
  context?: Record<string, any>;
}

export interface GuidedResponse {
  message: string;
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
  const messageNormalized = message.toLowerCase();

  if (
    messageNormalized.includes("cobrança") ||
    messageNormalized.includes("taxa") ||
    messageNormalized.includes("banco") ||
    messageNormalized.includes("cartão")
  ) {
    return "cobrança_indevida";
  }

  if (
    messageNormalized.includes("garantia") ||
    messageNormalized.includes("defeito") ||
    messageNormalized.includes("notebook") ||
    messageNormalized.includes("produto") ||
    messageNormalized.includes("empurra")
  ) {
    return "problemas_garantia";
  }

  if (
    messageNormalized.includes("pensão") ||
    messageNormalized.includes("alimentícia") ||
    messageNormalized.includes("pai") ||
    messageNormalized.includes("filho")
  ) {
    return "pensao_alimenticia";
  }

  if (
    messageNormalized.includes("vizinho") ||
    messageNormalized.includes("barulho") ||
    messageNormalized.includes("som alto") ||
    messageNormalized.includes("perturbação")
  ) {
    return "perturbacao_sossego";
  }

  if (
    messageNormalized.includes("demitida") ||
    messageNormalized.includes("rescisão") ||
    messageNormalized.includes("aviso prévio") ||
    messageNormalized.includes("fgts")
  ) {
    return "direitos_trabalhistas";
  }

  if (
    messageNormalized.includes("negativado") ||
    messageNormalized.includes("cpf") ||
    messageNormalized.includes("nunca fui cliente") ||
    messageNormalized.includes("limpar nome")
  ) {
    return "negativacao_indevida";
  }

  return "problema_geral";
}

export function extractSelectedOption(message: string): string | null {
  const messageNormalized = message.toLowerCase();

  // Busca por números (1, 2, 3, 4)
  const numberMatch = message.match(/(\d+)/);
  if (numberMatch) {
    const number = parseInt(numberMatch[1]);
    const options = [
      "negociação direta",
      "consumidor.gov.br",
      "procon",
      "defensoria pública",
    ];
    return options[number - 1] || null;
  }

  // Busca por palavras-chave
  if (
    messageNormalized.includes("negociar") ||
    messageNormalized.includes("direta")
  ) {
    return "negociação direta";
  }
  if (
    messageNormalized.includes("consumidor") ||
    messageNormalized.includes("gov") ||
    messageNormalized.includes("online")
  ) {
    return "consumidor.gov.br";
  }
  if (messageNormalized.includes("procon")) {
    return "procon";
  }
  if (
    messageNormalized.includes("defensoria") ||
    messageNormalized.includes("gratuito")
  ) {
    return "defensoria pública";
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
      return true; // Sempre move para OPTIONS após confirmação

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
      return false; // Fim do fluxo

    default:
      return false;
  }
}
