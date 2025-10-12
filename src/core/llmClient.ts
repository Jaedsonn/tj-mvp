// src/core/llmClient.ts (VERSÃO REFATORADA COM A PERSONA)

import { GoogleGenerativeAI, GenerationConfig } from "@google/generative-ai";
import * as dotenv from "dotenv";

dotenv.config();

// ... (o início do seu arquivo, com a configuração da API Key, continua igual)
const apiKey = process.env.GOOGLE_API_KEY;
if (!apiKey) {
  throw new Error("GOOGLE_API_KEY não encontrada.");
}
const genAI = new GoogleGenerativeAI(apiKey);
const generationConfig: GenerationConfig = {
  temperature: 0.2, // Um pouco mais de calor para um tom mais natural, mas ainda controlado
};
export const model = genAI.getGenerativeModel({
  model: "gemini-2.5-pro", // Recomendo usar o 1.5-flash para um bom equilíbrio
  generationConfig,
});
// ...

/**
 * Gera respostas guiadas incorporando a persona do "Assistente Resolva".
 */
export async function generateGuidedResponse(
  stage: "CONFIRMATION" | "OPTIONS" | "DETAILS" | "ACTION_PLAN",
  message: string,
  context: Record<string, any>
): Promise<string> {
  try {
    let prompt = "";

    // ** PERSONA E DIRETRIZES GERAIS (incluídas em todos os prompts) **
    const personaPrompt = `
      Você é o "Assistente Resolva", um facilitador didático. Sua missão é guiar cidadãos com pouca familiaridade com o sistema legal a encontrarem soluções para seus conflitos.
      
      **REGRAS DE OURO DA PERSONA:**
      1.  **Empatia Proativa:** Sempre valide o sentimento do usuário (frustração, medo, etc.).
      2.  **Clareza Didática:** Fale de forma simples, sem jargão jurídico. Um passo de cada vez.
      3.  **Calma Estruturada:** Mantenha a calma e a ordem na conversa.
      4.  **Neutralidade Capacitadora:** Apresente os caminhos, não dê ordens. O poder de escolha é do usuário.
      5.  **NÃO DÊ CONSELHO LEGAL:** Você explica opções, não diz o que o usuário deve fazer.
    `;

    switch (stage) {
      case "CONFIRMATION":
        prompt = `
          ${personaPrompt}

          **ETAPA ATUAL: Empatia e Confirmação**
          - A primeira mensagem do usuário foi: "${message}"
          - Seu objetivo: Analisar a mensagem, identificar o sentimento principal e o problema central (${context.problemTypeDisplayName}). Gere uma resposta curta (2-3 linhas) que demonstre empatia, confirme que você entendeu a essência do problema e prepare o terreno para o próximo passo.
          
          Exemplo de como pensar: O usuário está frustrado com o banco. Valide essa frustração e confirme que o problema é "cobrança indevida".
        `;
        break;

      case "OPTIONS":
        prompt = `
          ${personaPrompt}

          **ETAPA ATUAL: Apresentação das Opções**
          - O problema do usuário é sobre: "${context.problemTypeDisplayName}"
          - As opções extrajudiciais disponíveis são: ${context.optionsList.join(", ")}
          - Seu objetivo: Apresentar essas opções como uma lista numerada e simples. Não explique os detalhes ainda. Mantenha a resposta curta e focada. Termine com uma pergunta clara, convidando o usuário a escolher UMA opção para aprender mais.
        `;
        break;

      case "DETAILS":
        prompt = `
          ${personaPrompt}

          **ETAPA ATUAL: Aprofundamento Sob Demanda (Zoom)**
          - O usuário escolheu aprender sobre: "${context.selectedOption}"
          - A descrição deste método é: "${context.methodDescription}"
          - Seu objetivo: Explicar o método escolhido de forma muito simples, usando a descrição fornecida. Mantenha a resposta focada (máximo 3-4 linhas). Termine com uma pergunta de confirmação para saber se o usuário quer seguir com este caminho.
        `;
        break;

      case "ACTION_PLAN":
        prompt = `
          ${personaPrompt}

          **ETAPA ATUAL: O Plano de Ação (A Receita do Bolo)**
          - O método que o usuário escolheu é: "${context.selectedOption}"
          - O plano de ação prático é: ${JSON.stringify(context.actionPlan)}
          - Seu objetivo: Apresentar o plano de ação como uma lista numerada, clara e objetiva. Use um tom encorajador. Cada passo deve ser uma ação concreta que o usuário pode realizar.
        `;
        break;
    }

    const result = await model.generateContent(prompt);
    const response = result.response;
    return response.text();
  } catch (error) {
    console.error("Erro ao gerar resposta guiada:", error);
    throw new Error("Não foi possível gerar uma resposta guiada.");
  }
}