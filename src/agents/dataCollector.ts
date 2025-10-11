/**
 * Data Collector Agent - Specialized in asking specific questions
 * This agent generates contextual questions based on the topic/data needed
 */

/**
 * Question templates for different data collection topics
 */
const questionTemplates: Record<string, string[]> = {
  objetivo: [
    "Qual é exatamente a decisão que você precisa tomar? Descreva a situação com o máximo de detalhes possível.",
    "Me conte mais sobre o contexto desta decisão. O que está motivando esta escolha?",
    "Qual é o seu objetivo principal com esta decisão?",
  ],
  orcamento: [
    "Qual é o seu orçamento disponível para esta decisão?",
    "Existe alguma restrição orçamentária que eu deveria considerar?",
    "Qual faixa de investimento você considera aceitável?",
    "Você tem um limite máximo de gastos em mente?",
  ],
  prazo: [
    "Qual é o prazo para tomar esta decisão?",
    "Existe alguma urgência específica ou deadline que devo considerar?",
    "Quando você precisa implementar essa decisão?",
    "Há alguma data limite importante para este processo?",
  ],
  criterios: [
    "Quais são os critérios mais importantes para você nesta decisão?",
    "O que você considera essencial versus desejável?",
    "Que fatores são dealbreakers (inaceitáveis) para você?",
  ],
  restricoes: [
    "Existem restrições específicas que eu deveria conhecer?",
    "Há limitações técnicas, legais ou pessoais a considerar?",
    "Que obstáculos você antecipa?",
  ],
  alternativas: [
    "Você já identificou algumas opções possíveis?",
    "Que alternativas você está considerando até agora?",
    "Existe alguma solução que você já tem em mente?",
  ],
};

/**
 * Contextual follow-up questions based on previous answers
 */
const followUpQuestions: Record<string, (data: any) => string> = {
  objetivo: (data) => {
    if (data.objetivo && data.objetivo.length < 50) {
      return "Pode dar mais detalhes sobre esta decisão? Quanto mais contexto você fornecer, melhor posso ajudá-lo.";
    }
    return "Entendi o objetivo. Agora preciso conhecer suas restrições.";
  },
  orcamento: (data) => {
    if (
      data.orcamento &&
      typeof data.orcamento === "string" &&
      data.orcamento.toLowerCase().includes("não")
    ) {
      return "Mesmo sem um orçamento definido, é útil ter uma noção de faixa de valores. Isso é um investimento de centenas, milhares ou mais?";
    }
    return "Perfeito, isso me ajuda a filtrar as opções adequadas.";
  },
  prazo: (data) => {
    if (data.prazo && data.prazo.toLowerCase().includes("urgente")) {
      return "Entendo a urgência. Vou focar em soluções que podem ser implementadas rapidamente.";
    }
    return "Ótimo, com esse prazo posso sugerir as melhores alternativas.";
  },
};

/**
 * Main data collector function
 * @param topic - The type of data to collect (objetivo, orcamento, prazo, etc.)
 * @param collectedData - Previously collected data for context
 * @returns Promise<string> - Question to ask the user
 */
export async function runDataCollector(
  topic: string,
  collectedData: Record<string, any> = {}
): Promise<string> {
  try {
    // Check if we already have data for this topic and need a follow-up
    if (collectedData[topic] && followUpQuestions[topic]) {
      const followUp = followUpQuestions[topic](collectedData);
      if (followUp) {
        return followUp;
      }
    }

    // Get appropriate questions for the topic
    const questions = questionTemplates[topic.toLowerCase()];

    if (!questions || questions.length === 0) {
      return generateGenericQuestion(topic);
    }

    // Select question based on context and previously collected data
    const selectedQuestion = selectContextualQuestion(
      topic,
      questions,
      collectedData
    );

    return selectedQuestion;
  } catch (error) {
    console.error(`Erro no data collector para tópico "${topic}":`, error);
    return generateGenericQuestion(topic);
  }
}

/**
 * Selects the most appropriate question based on context
 * @param topic - Current topic
 * @param questions - Available questions for the topic
 * @param collectedData - Previously collected data
 * @returns Selected question string
 */
function selectContextualQuestion(
  topic: string,
  questions: string[],
  collectedData: Record<string, any>
): string {
  // If this is the first question for this topic, use the first (most direct) question
  if (!collectedData[topic]) {
    return questions[0] || "";
  }

  // If we have some data but it's incomplete, use follow-up questions
  const incompleteResponses = [
    "não sei",
    "não tenho certeza",
    "talvez",
    "depende",
  ];
  const currentData = collectedData[topic];

  if (
    typeof currentData === "string" &&
    incompleteResponses.some((phrase) =>
      currentData.toLowerCase().includes(phrase)
    )
  ) {
    return questions[1] || questions[0] || "";
  }

  // Use alternative questions if available
  const questionIndex = Math.min(1, questions.length - 1);
  return questions[questionIndex] || questions[0] || "";
}

/**
 * Generates a generic question when specific templates aren't available
 * @param topic - Topic to ask about
 * @returns Generic question string
 */
function generateGenericQuestion(topic: string): string {
  const genericTemplates = [
    `Pode me contar mais sobre ${topic}?`,
    `Que informações você tem sobre ${topic}?`,
    `Como você descreveria ${topic} no contexto desta decisão?`,
    `Existe algo específico sobre ${topic} que eu deveria saber?`,
  ];

  return genericTemplates[0] || `Me conte mais sobre ${topic}.`;
}

/**
 * Validates if the collected data for a topic is complete
 * @param topic - Topic to validate
 * @param data - Data to validate
 * @returns boolean - true if data is complete
 */
export function isDataComplete(topic: string, data: any): boolean {
  if (!data) return false;

  // Basic completeness checks
  if (typeof data === "string") {
    const minLength = topic === "objetivo" ? 20 : 5;
    return data.trim().length >= minLength;
  }

  if (typeof data === "number") {
    return data > 0;
  }

  if (typeof data === "object") {
    return Object.keys(data).length > 0;
  }

  return false;
}

/**
 * Gets a summary question to confirm collected data
 * @param topic - Topic to summarize
 * @param data - Collected data
 * @returns Confirmation question
 */
export function getConfirmationQuestion(topic: string, data: any): string {
  const summaries: Record<string, (data: any) => string> = {
    objetivo: (data) =>
      `Então você quer decidir sobre: "${data}". Está correto?`,
    orcamento: (data) => `Seu orçamento é de: ${data}. Confirma?`,
    prazo: (data) => `O prazo é: ${data}. Isso mesmo?`,
  };

  const summaryFn = summaries[topic];
  if (summaryFn) {
    return summaryFn(data);
  }

  return `Confirmando: ${topic} = ${data}. Está correto?`;
}
