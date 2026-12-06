import { z } from "zod";

export const sessionIdSchema = z
  .string()
  .trim()
  .regex(/^[A-Za-z0-9_-]{1,128}$/, "sessionId deve ter de 1 a 128 caracteres: letras, números, _ ou -");

export const chatRequestSchema = z.object({
  sessionId: sessionIdSchema.optional(),
  message: z
    .string({ required_error: "message é obrigatório" })
    .trim()
    .min(1, "A mensagem não pode estar vazia")
    .max(2000, "A mensagem pode ter no máximo 2000 caracteres"),
  /** Padrão true: o chatbot é de orientação jurídica guiada. */
  useGuidedMode: z.boolean().default(true),
});

export const sessionParamsSchema = z.object({ sessionId: sessionIdSchema });

export const historyQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(500).default(100),
});
