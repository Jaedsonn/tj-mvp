import { GoogleGenerativeAI, GenerationConfig } from "@google/generative-ai";
import * as dotenv from "dotenv";
import {
  identifyProblemCategory,
  getOptionsForCategory,
  getOptionDetails,
} from "./knowledgeBase";

dotenv.config();

const apiKey = process.env.GOOGLE_API_KEY;

if (!apiKey) {
  throw new Error(
    "GOOGLE_API_KEY não encontrada nas variáveis de ambiente. Verifique se o arquivo .env está configurado corretamente."
  );
}

const genAI = new GoogleGenerativeAI(apiKey);

const generationConfig: GenerationConfig = {
  temperature: 0.1,
};

export const model = genAI.getGenerativeModel({
  model: "gemini-2.0-flash-lite",
  generationConfig,
});

export const geminiClient = genAI;

export async function generateResponse(
  message: string,
  conversationHistory: Array<{ role: "user" | "model"; content: string }> = []
): Promise<string> {
  try {
    const history = conversationHistory.map((msg) => ({
      role: msg.role,
      parts: [{ text: msg.content }],
    }));

    const chat = model.startChat({ history });

    const result = await chat.sendMessage(message);
    const response = result.response;

    return response.text();
  } catch (error) {
    console.error("Erro ao gerar resposta com Gemini:", error);
    throw new Error("Não foi possível gerar uma resposta. Tente novamente.");
  }
}

export async function generateSingleResponse(message: string): Promise<string> {
  try {
    const result = await model.generateContent(message);
    const response = result.response;

    return response.text();
  } catch (error) {
    console.error("Erro ao gerar resposta simples com Gemini:", error);
    throw new Error("Não foi possível gerar uma resposta. Tente novamente.");
  }
}

export async function generateGuidedResponse(
  stage: "CONFIRMATION" | "OPTIONS" | "DETAILS" | "ACTION_PLAN",
  message: string,
  context?: Record<string, any>
): Promise<string[]> {
  try {
    let prompts: string[] = [];

    switch (stage) {
      case "CONFIRMATION": {
        const category = identifyProblemCategory(message);

        prompts = [
          `Você é um assistente jurídico empático e objetivo.

Usuário disse: "${message}"
Categoria identificada: ${category.name}
Descrição: ${category.description}

Crie uma resposta breve (máximo 2 linhas) que:
- Mostre empatia e confirme que entendeu o problema
- Use linguagem simples e acolhedora
- NÃO liste opções ainda

Exemplo: "Entendi sua situação com ${category.name.toLowerCase()}. Vou te mostrar os caminhos para resolver isso."`,

          `Agora liste as opções extrajudiciais disponíveis para ${
            category.name
          }:

${category.extrajudicialOptions
  .map((opt, idx) => `${idx + 1}. **${opt.name}** - ${opt.description}`)
  .join("\n")}

Termine com: "Qual dessas opções você quer conhecer melhor?"`,
        ];
        break;
      }

      case "OPTIONS": {
        const categoryId = context?.problemType || "dividas_consumo";
        const options = getOptionsForCategory(categoryId);

        prompts = [
          `Você é um assistente jurídico. Crie uma mensagem de TRANSIÇÃO curta (1 linha).

Exemplo: "Para resolver isso de forma extrajudicial, você tem estas opções:"`,

          `Liste as opções disponíveis de forma clara:

${options
  .map((opt, idx) => `${idx + 1}. **${opt.name}** - ${opt.description}`)
  .join("\n")}

Termine com: "Qual dessas opções você quer conhecer melhor?"`,
        ];
        break;
      }

      case "DETAILS": {
        const categoryId = context?.problemType || "dividas_consumo";
        const selectedOptionName = context?.selectedOption;
        const optionDetails = getOptionDetails(categoryId, selectedOptionName);

        if (!optionDetails) {
          prompts = [
            `Desculpe, não encontrei informações sobre essa opção. Pode escolher outra opção?`,
          ];
        } else {
          prompts = [
            `Você é um assistente jurídico que explica opções de forma clara.

Opção escolhida: **${optionDetails.name}**

INFORMAÇÕES:
- Descrição: ${optionDetails.description}
- Quando usar: ${optionDetails.when}
- Tipo: ${optionDetails.type}
${optionDetails.costInfo ? `- Custo: ${optionDetails.costInfo}` : ""}
${optionDetails.url ? `- Link: ${optionDetails.url}` : ""}

Crie uma explicação objetiva (máximo 4 linhas) que:
- Explique o que é e quando usar
- Mencione se é presencial, online ou ambos
- Se houver custo, mencione
- Use linguagem simples
- Termine perguntando se faz sentido

Exemplo:
"O **${optionDetails.name}** ${optionDetails.description}. ${
              optionDetails.when
            }. É ${optionDetails.type}${
              optionDetails.costInfo
                ? ` e custa ${optionDetails.costInfo}`
                : " e é gratuito"
            }. Este caminho parece fazer sentido para você?"`,
          ];
        }
        break;
      }

      case "ACTION_PLAN": {
        const categoryId = context?.problemType || "dividas_consumo";
        const selectedOptionName = context?.selectedOption;
        const optionDetails = getOptionDetails(categoryId, selectedOptionName);

        if (!optionDetails || !optionDetails.steps) {
          prompts = [
            `Perfeito! Para seguir em frente com essa opção, recomendo que você:

1. Reúna todos os documentos relacionados ao seu problema
2. Anote todas as informações importantes (datas, valores, nomes)
3. Procure orientação no órgão ou serviço escolhido

Boa sorte! Se precisar de mais ajuda, estou aqui. ✅`,
          ];
        } else {
          prompts = [
            `Você é um assistente jurídico que cria planos de ação práticos.

Método escolhido: **${optionDetails.name}**

PASSOS REAIS:
${optionDetails.steps.map((step, idx) => `${idx + 1}. ${step}`).join("\n")}

${optionDetails.url ? `Link útil: ${optionDetails.url}` : ""}
${optionDetails.costInfo ? `Custo estimado: ${optionDetails.costInfo}` : ""}

Formate isso de forma clara e motivadora, usando os passos fornecidos. Adicione emojis e termine com uma mensagem de encorajamento.

Exemplo:
"Perfeito! Aqui está seu plano para usar **${optionDetails.name}**:

${optionDetails.steps.map((step, idx) => `**${idx + 1}. ${step}**`).join("\n")}

${optionDetails.url ? `🔗 Acesse: ${optionDetails.url}` : ""}
${optionDetails.costInfo ? `💰 ${optionDetails.costInfo}` : ""}

✅ Siga esses passos e você vai conseguir resolver!"`,
          ];
        }
        break;
      }
    }

    const responses: string[] = [];
    for (const prompt of prompts) {
      const result = await model.generateContent(prompt);
      const response = result.response;
      responses.push(response.text());
    }

    return responses;
  } catch (error) {
    console.error("Erro ao gerar resposta guiada:", error);
    throw new Error(
      "Não foi possível gerar uma resposta guiada. Tente novamente."
    );
  }
}

export async function verifyConnection(): Promise<boolean> {
  try {
    const testModel = genAI.getGenerativeModel({
      model: "gemini-1.5-pro-latest",
    });
    const result = await testModel.generateContent("Test connection");
    return !!result.response;
  } catch (error) {
    console.error("Erro ao verificar conexão com API do Gemini:", error);
    return false;
  }
}
