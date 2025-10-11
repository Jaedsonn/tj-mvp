import { GoogleGenerativeAI, GenerationConfig } from "@google/generative-ai";
import * as dotenv from "dotenv";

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
  message: string,
  stage: "CONFIRMATION" | "OPTIONS" | "DETAILS" | "ACTION_PLAN",
  context?: Record<string, any>
): Promise<string> {
  try {
    let prompt = "";

    switch (stage) {
      case "CONFIRMATION":
        prompt = `Você é um assistente jurídico empático que ajuda pessoas simples como Maria da Paz (microempreendedora), Lucas (estudante), Juliana (diarista) e Carlos (aposentado).

ETAPA 1 - EMPATIA E CONFIRMAÇÃO:
- O usuário disse: "${message}"
- Sua missão: Mostrar empatia e confirmar que entendeu o problema
- Seja breve (máximo 2 linhas)
- Use linguagem simples e acolhedora
- Valide o sentimento da pessoa
- Termine apresentando brevemente as soluções

Exemplo de resposta:
"Entendi. É realmente frustrante lidar com uma cobrança indevida, especialmente quando o atendimento do banco não ajuda. Essa é uma situação comum de Direito do Consumidor e, o mais importante, tem solução."`;
        break;

      case "OPTIONS":
        prompt = `Você é um assistente jurídico que apresenta opções simples para pessoas com pouca escolaridade.

ETAPA 2 - APRESENTAR OPÇÕES:
- Problema identificado: ${context?.problemType || "problema legal"}
- Sua missão: Apresentar 3-4 opções principais de forma numerada
- Seja objetivo (máximo 4 linhas)
- Use nomes simples para cada opção
- Termine com uma pergunta convidativa

Exemplo de resposta:
"Para resolver isso sem precisar ir à Justiça, estes são os caminhos mais comuns:

1. **Negociação Direta**
2. **Consumidor.gov.br** 
3. **PROCON**
4. **Defensoria Pública**

Qual dessas opções você gostaria de conhecer primeiro?"`;
        break;

      case "DETAILS":
        prompt = `Você é um assistente jurídico que explica uma única opção de forma clara.

ETAPA 3 - DETALHAR UMA OPÇÃO:
- Opção escolhida: ${context?.selectedOption || "uma das opções"}
- Sua missão: Explicar essa opção específica
- Seja claro e direto (máximo 4 linhas)
- Explique o que é e quando usar
- Termine perguntando se faz sentido

Exemplo de resposta:
"Ótima escolha! O **Consumidor.gov.br** funciona assim:

Uma plataforma online do Governo Federal onde você pode registrar uma reclamação diretamente contra uma empresa cadastrada. É gratuito e a empresa tem prazo para responder.

**Quando usar:** Quando você prefere resolver online e quer que o governo pressione a empresa.

Este caminho parece fazer sentido para você?"`;
        break;

      case "ACTION_PLAN":
        prompt = `Você é um assistente jurídico que cria planos de ação práticos.

ETAPA 4 - PLANO DE AÇÃO:
- Método escolhido: ${context?.selectedMethod || "método selecionado"}
- Sua missão: Dar um passo a passo prático
- Máximo 3-4 passos numerados
- Cada passo deve ser uma ação concreta
- Use linguagem de "receita de bolo"

Exemplo de resposta:
"Perfeito! Aqui está seu plano de ação para usar o **Consumidor.gov.br**:

**1. Acesse o site:** Entre em consumidor.gov.br e faça seu cadastro
**2. Registre a reclamação:** Escolha a empresa, descreva o problema e anexe provas
**3. Acompanhe:** Você receberá e-mails sobre o andamento

✅ Segue esses passos e você vai conseguir resolver!"`;
        break;
    }

    const result = await model.generateContent(prompt);
    const response = result.response;
    return response.text();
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
