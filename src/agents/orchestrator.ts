import { model } from "../core/llmClient";
import { ConversationState, ConversationNode } from "../types";
import { knowledgeBase, KnowledgeBase } from "../core/knowledge";

/**
 * State transitions mapping - defines possible next states from each current state
 */
const stateTransitions: Record<string, string[]> = {
  inicio: ["COLETAR_INFO_CONFLITO"],
  indicando_via_judicial: ["INDICAR_VIA_JUDICIAL"],
  coletando_info_conflito: ["IDENTIFICAR_TIPO_CONFLITO", "INDICAR_VIA_JUDICIAL"],
  identificando_tipo_conflito: ["APRESENTAR_METODOS", "INDICAR_VIA_JUDICIAL"],
  apresentando_metodos  : ["APROFUNDAR_METODO", "FINALIZAR"],
  aprofundando_metodo_escolhido: ["FORNECER_PLANO_ACAO", "APRESENTAR_METODOS", "FINALIZAR"],
  fornecendo_recomendacao: ["FINALIZAR", "ANALISAR_OPCOES"],
  fornecendo_plano_acao: ["FINALIZAR"],
  finalizado: ["REINICIAR"],
};

/**
 * Maps orchestrator decisions to conversation nodes
 */
const decisionToNodeMap: Record<string, ConversationNode> = {
  COLETAR_INFO_CONFLITO: "coletando_info_conflito",

  IDENTIFICAR_TIPO_CONFLITO: "identificando_tipo_conflito",

  APRESENTAR_METODOS: "apresentando_metodos",

  APROFUNDAR_METODO: "aprofundando_metodo_escolhido",

  FORNECER_PLANO_ACAO: "fornecendo_plano_acao",

  INDICAR_VIA_JUDICIAL: "indicando_via_judicial",

  FINALIZAR: "finalizado",

  REINICIAR: "inicio",
};

/**
 * Orchestrator agent - decides the next step in the conversation flow
 * Uses Google Gemini to analyze conversation state and determine next action
 * @param state - Current conversation state
 * @returns Promise<string> - Next step decision
 */
export async function runOrchestrator(
  state: ConversationState
): Promise<string> {
  try {
    // Get possible transitions from current state
    const possibleSteps = stateTransitions[state.currentNode] || [];

    if (possibleSteps.length === 0) {
      console.warn(
        `Nenhuma transição disponível para o estado: ${state.currentNode}`
      );
      return "FINALIZAR";
    }

    // Build detailed prompt for Gemini
    const prompt = buildOrchestratorPrompt(state, possibleSteps);

    // Initialize chat with conversation history
    const chat = model.startChat({
      history: state.history,
    });

    // Send prompt to Gemini
    const result = await chat.sendMessage(prompt);
    const response = result.response;
    const responseText = response.text().trim().toUpperCase();

    // Extract and validate the decision
    const decision = extractDecision(responseText, possibleSteps);

    console.log(
      `Orchestrator decision: ${decision} (from current node: ${state.currentNode})`
    );
    return decision;
  } catch (error) {
    console.error("Erro no agente orquestrador:", error);
    // Fallback to a safe default based on current state
    return getFallbackDecision(state.currentNode);
  }
}

// Importe seus tipos, se este arquivo for separado
// import { ConversationState } from '../types';

/**
 * Constrói o prompt para o agente orquestrador, especializando-o no fluxo
 * de resolução extrajudicial de conflitos.
 * @param state O estado atual da conversa.
 * @param possibleSteps Uma lista de decisões válidas a partir do nó atual.
 * @returns Uma string de prompt detalhada para o LLM.
 */


function buildOrchestratorPrompt(
  state: ConversationState,
  possibleSteps: string[],
  conflictCategoryKey?: string
): string {
  // Extrai a última mensagem do usuário para dar mais contexto ao LLM.
  // Isso é crucial para que a IA possa reagir ao que foi dito por último.
  const lastUserMessage =
    state.history.findLast((msg) => msg.role === "user")?.parts[0]?.text ||
    "Nenhuma mensagem do usuário ainda.";


  let knowledgeContext = "O tipo ainda não foi identificado";

  if(conflictCategoryKey && knowledgeBase[conflictCategoryKey]){
    const category = knowledgeBase[conflictCategoryKey];
    const extrajudicialOptions = category.extrajudicial.map(m => m.name).join(",");

     knowledgeContext = `
    # CONHECIMENTO ESPECÍFICO SOBRE O CASO ATUAL
    - Categoria do Conflito: ${category.displayName}
    - Opções Extrajudiciais que podem ser apresentadas: ${extrajudicialOptions}
    `;
  }
  // A string de dados coletados ainda pode ser útil, mas é menos crítica agora.
  const collectedDataString =
    Object.keys(state.collectedData).length > 0
      ? JSON.stringify(state.collectedData, null, 2)
      : "Nenhum dado coletado ainda.";

  return `
Você é um agente orquestrador especialista em guiar usuários para a resolução extrajudicial de conflitos. Sua função é determinar o próximo passo lógico em uma conversa, agindo como um roteador.

# ESTADO ATUAL DA CONVERSA
- Nó atual: "${state.currentNode}"
- Última mensagem do usuário: "${lastUserMessage}"
- Dados coletados: ${collectedDataString}

${knowledgeContext}

# CONTEXTO E OBJETIVO
O usuário possui um conflito e busca uma solução fora da via judicial. Sua tarefa é analisar a ÚLTIMA MENSAGEM DO USUÁRIO e o ESTADO ATUAL para determinar o próximo passo na jornada de resolução.

# PASSOS VÁLIDOS A PARTIR DE "${state.currentNode}":
${possibleSteps.map((step) => `- ${step}`).join("\n")}

# DIRETRIZES DE DECISÃO (LEIA COM ATENÇÃO)
Sua decisão deve seguir a lógica da jornada de resolução de conflitos:

- Se o estado é 'inicio': A conversa está apenas começando. O próximo passo é sempre coletar as informações iniciais.
  => Escolha: COLETAR_INFO_CONFLITO

- Se o estado é 'coletando_info_conflito': Analise a última mensagem.
  - Se o usuário descreveu o problema, o próximo passo é usar essa informação para classificar o conflito.
    => Escolha: IDENTIFICAR_TIPO_CONFLITO
  - Se o usuário descreveu uma situação que claramente envolve um crime (roubo, agressão, etc.), a via extrajudicial não é adequada.
    => Escolha: INDICAR_VIA_JUDICIAL

- Se o estado é 'identificando_tipo_conflito': O bot já categorizou o caso. O próximo passo é apresentar as soluções.
  => Escolha: APRESENTAR_METODOS

- Se o estado é 'apresentando_metodos': Analise a última mensagem.
  - Se o usuário demonstrou interesse em um método específico (ex: "me fale mais sobre mediação"), o próximo passo é aprofundar nesse método.
    => Escolha: APROFUNDAR_METODO
  - Se o usuário parece satisfeito ou agradece, encerrando o assunto.
    => Escolha: FINALIZAR

- Se o estado é 'aprofundando_metodo_escolhido': Analise a última mensagem.
  - Se o usuário entendeu o método e parece pronto para agir (ex: "sim, quero tentar isso").
    => Escolha: FORNECER_PLANO_ACAO
  - Se o usuário ainda tem dúvidas ou quer comparar com outra opção.
    => Escolha: APRESENTAR_METODOS

- Se o estado é 'fornecendo_plano_acao' ou 'indicando_via_judicial': O ciclo principal terminou. O próximo passo é encerrar a conversa.
  => Escolha: FINALIZAR

# INSTRUÇÃO FINAL
Analise todo o contexto fornecido e responda APENAS com o identificador do próximo passo que você escolheu da lista de "PASSOS VÁLIDOS".
NÃO inclua saudações, explicações ou qualquer texto adicional. Sua resposta deve ser unicamente o identificador em MAIÚSCULAS.

Exemplo de resposta esperada: IDENTIFICAR_TIPO_CONFLITO
`;
}

/**
 * Extracts decision from Gemini response and validates it
 * @param responseText - Raw response from Gemini
 * @param possibleSteps - Valid possible steps
 * @returns Valid decision string
 */
function extractDecision(
  responseText: string,
  possibleSteps: string[]
): string {
  // Try to find exact match first
  for (const step of possibleSteps) {
    if (responseText.includes(step)) {
      return step;
    }
  }

  // If no exact match, try partial matching
  for (const step of possibleSteps) {
    const stepWords = step.split("_");
    const hasAllWords = stepWords.every((word) => responseText.includes(word));
    if (hasAllWords) {
      return step;
    }
  }

  // Fallback to first possible step
  console.warn(
    `Não foi possível extrair decisão válida de: "${responseText}". Usando fallback: ${possibleSteps[0]}`
  );
  return possibleSteps[0] || "FINALIZAR";
}

/**
 * Provides fallback decision when orchestrator fails
 * @param currentNode - Current conversation node
 * @returns Safe fallback decision
 */
function getFallbackDecision(currentNode: string): string {
  const fallbacks: Record<string, string> = {
    COLETAR_INFO_CONFLITO: "coletando_info_conflito",
    IDENTIFICAR_TIPO_CONFLITO: "identificando_tipo_conflito",
    APRESENTAR_METODOS: "apresentando_metodos",
    APROFUNDAR_METODO: "aprofundando_metodo_escolhido",
    FORNECER_PLANO_ACAO: "fornecendo_plano_acao",
    INDICAR_VIA_JUDICIAL: "indicando_via_judicial",
    FINALIZAR: "finalizado",
    REINICIAR: "inicio",
  };

  return fallbacks[currentNode] || "FINALIZAR";
}

/**
 * Converts orchestrator decision to conversation node
 * @param decision - Decision from orchestrator
 * @returns ConversationNode
 */
export function getNodeFromDecision(decision: string): ConversationNode {
  return decisionToNodeMap[decision] || "finalizado";
}
