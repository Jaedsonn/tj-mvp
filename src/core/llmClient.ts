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
}


export const model = genAI.getGenerativeModel({
  model: "gemini-2.0-flash-lite",
  generationConfig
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
