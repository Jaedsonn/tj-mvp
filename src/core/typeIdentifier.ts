import { model } from '../core/llmClient';
import { knowledgeBase } from '../core/knowledge';

/**
 * Agente especialista em classificar a mensagem inicial do usuário em uma das
 * categorias pré-definidas na base de conhecimento.
 * @param userMessage A primeira mensagem enviada pelo usuário.
 * @returns A chave da categoria (ex: "familia", "dividasConsumo").
 */
export async function runTypeIdentifier(userMessage: string): Promise<string> {
  // Pega as chaves válidas diretamente da nossa "fonte da verdade"
  const validCategories = Object.keys(knowledgeBase);

  // Cria uma descrição de cada categoria para ajudar o LLM a decidir
  const categoryDescriptions = validCategories.map(key => 
    `- ${key}: Para problemas sobre ${knowledgeBase[key].displayName.toLowerCase()}`
  ).join('\n');

  const prompt = `
# TAREFA
Você é um especialista em triagem de casos jurídicos. Sua única função é analisar a mensagem do usuário e classificá-la em UMA das categorias válidas abaixo.

# CATEGORIAS VÁLIDAS E SUAS DESCRIÇÕES
${categoryDescriptions}

# MENSAGEM DO USUÁRIO PARA CLASSIFICAR
"${userMessage}"

# INSTRUÇÃO
Analise a mensagem do usuário e retorne APENAS a chave da categoria mais apropriada.
Sua resposta deve ser uma única palavra da lista de chaves (ex: familia, questoesTrabalhistas, etc.).
Não inclua saudações, explicações ou qualquer outro texto.

Exemplo de Resposta Esperada:
familia
`;

  try {
    const result = await model.generateContent(prompt);
    const responseText = result.response.text().trim();

    // Uma camada de segurança: verificamos se a resposta do LLM é uma das nossas chaves válidas.
    if (validCategories.includes(responseText)) {
      console.log(`[TypeIdentifier] Problema classificado como: ${responseText}`);
      return responseText;
    } else {
      console.warn(`[TypeIdentifier] LLM retornou uma categoria inválida: "${responseText}". Usando fallback.`);
      // Se o LLM falhar, retornamos uma categoria genérica como segurança.
      return "danosMorais";
    }
  } catch (error) {
    console.error("Erro no Agente TypeIdentifier:", error);
    // Em caso de erro na API, também usamos um fallback seguro.
    return "danosMorais";
  }
}