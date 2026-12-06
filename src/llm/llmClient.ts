import { GoogleGenAI } from "@google/genai";
import { LlmUnavailableError } from "../lib/errors.js";
import type { ChatMessage } from "../domain/types.js";

export interface GenerateRequest {
  systemInstruction: string;
  /** Prompt único ou histórico multi-turno (o último item deve ser do usuário). */
  contents: string | ChatMessage[];
  temperature?: number;
  maxOutputTokens?: number;
}

/** Abstração do provedor de IA: o resto da aplicação não conhece o SDK do Gemini. */
export interface LlmClient {
  readonly available: boolean;
  generate(request: GenerateRequest): Promise<string>;
}

export class GeminiClient implements LlmClient {
  readonly available = true;
  private readonly ai: GoogleGenAI;

  constructor(
    apiKey: string,
    private readonly model: string,
    private readonly timeoutMs: number,
  ) {
    this.ai = new GoogleGenAI({ apiKey });
  }

  async generate({ systemInstruction, contents, temperature = 0.3, maxOutputTokens = 600 }: GenerateRequest) {
    const response = await this.ai.models.generateContent({
      model: this.model,
      contents:
        typeof contents === "string"
          ? contents
          : contents.map((m) => ({ role: m.role, parts: [{ text: m.content }] })),
      config: {
        systemInstruction,
        temperature,
        maxOutputTokens,
        // Sem timeout, uma chamada travada segura a requisição HTTP indefinidamente.
        abortSignal: AbortSignal.timeout(this.timeoutMs),
      },
    });

    const output = response.text?.trim();
    if (!output) throw new Error("Resposta vazia do modelo");
    return output;
  }
}

/** Usado quando não há GOOGLE_API_KEY: a API sobe mesmo assim (modo guiado usa fallbacks). */
export class UnavailableLlmClient implements LlmClient {
  readonly available = false;
  async generate(): Promise<string> {
    throw new LlmUnavailableError("GOOGLE_API_KEY não configurada: o modo de chat geral está desativado.");
  }
}
