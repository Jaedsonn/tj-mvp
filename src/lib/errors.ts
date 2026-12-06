/** Erro de aplicação com status HTTP e código estável para o frontend. */
export class AppError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = "AppError";
  }
}

export class NotFoundError extends AppError {
  constructor(message = "Recurso não encontrado") {
    super(404, "NOT_FOUND", message);
  }
}

/** Duas requisições tentaram avançar a mesma conversa ao mesmo tempo. */
export class ConcurrencyError extends AppError {
  constructor() {
    super(
      409,
      "CONVERSATION_CONFLICT",
      "A conversa foi atualizada por outra requisição. Envie a mensagem novamente.",
    );
  }
}

export class LlmUnavailableError extends AppError {
  constructor(message = "O serviço de IA está indisponível no momento.") {
    super(503, "LLM_UNAVAILABLE", message);
  }
}
