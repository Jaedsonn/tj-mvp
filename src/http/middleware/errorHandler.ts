import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import { AppError } from "../../lib/errors.js";
import type { Logger } from "../../lib/logger.js";

interface HttpError extends Error {
  status?: number;
  type?: string;
}

/** Formato único de erro: { success: false, error: { code, message, details? }, requestId }. */
export function errorHandler(logger: Logger, exposeInternalErrors: boolean) {
  // Express reconhece error handlers pela aridade 4, então `_next` precisa existir.
  return (err: unknown, req: Request, res: Response, _next: NextFunction) => {
    const requestId = res.locals.requestId as string | undefined;
    const send = (status: number, code: string, message: string, details?: unknown) =>
      res.status(status).json({ success: false, error: { code, message, ...(details ? { details } : {}) }, requestId });

    if (err instanceof ZodError) {
      return send(400, "VALIDATION_ERROR", "Requisição inválida", err.issues.map((i) => ({ path: i.path.join("."), message: i.message })));
    }
    if (err instanceof AppError) {
      if (err.status >= 500) logger.warn({ err, requestId }, err.message);
      return send(err.status, err.code, err.message, err.details);
    }

    const httpErr = err as HttpError;
    if (httpErr?.type === "entity.parse.failed") return send(400, "INVALID_JSON", "JSON malformado no corpo da requisição");
    if (httpErr?.type === "entity.too.large") return send(413, "PAYLOAD_TOO_LARGE", "Corpo da requisição muito grande");

    logger.error({ err, requestId, path: req.path }, "Erro não tratado");
    return send(
      500,
      "INTERNAL_ERROR",
      exposeInternalErrors && httpErr?.message ? httpErr.message : "Erro interno do servidor",
    );
  };
}
