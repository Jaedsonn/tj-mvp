import request from "supertest";
import { describe, expect, it } from "vitest";
import { ConcurrencyError } from "../src/lib/errors.js";
import { toAlternatingHistory } from "../src/services/chatService.js";
import { buildTestApp } from "./helpers.js";

describe("POST /api/chat", () => {
  it("cria sessão, persiste estado e mensagens", async () => {
    const { app } = buildTestApp();
    const res = await request(app).post("/api/chat").send({ message: "Meu banco está me cobrando uma taxa indevida" });

    expect(res.status).toBe(200);
    expect(res.body.sessionId).toMatch(/^session_[0-9a-f-]{36}$/);
    expect(res.body.stage).toBe("OPTIONS");
    expect(res.body.messages).toHaveLength(2);
    expect(res.body.response).toContain("PROCON");

    const history = await request(app).get(`/api/chat/history/${res.body.sessionId}`);
    expect(history.body.messageCount).toBe(3);
    expect(history.body.currentStage).toBe("OPTIONS");
    expect(history.body.history[0]).toMatchObject({ role: "user" });
  });

  it("usa fallback quando o LLM falha, sem derrubar a conversa", async () => {
    const { app, llm } = buildTestApp();
    llm.fail = true;
    const res = await request(app).post("/api/chat").send({ sessionId: "s1", message: "fui demitido" });
    expect(res.status).toBe(200);
    expect(res.body.degraded).toBe(true);
    expect(res.body.messages[0]).toContain("Questões Trabalhistas");
  });

  it("modo geral envia histórico alternado ao LLM", async () => {
    const { app, llm } = buildTestApp();
    await request(app).post("/api/chat").send({ sessionId: "g1", message: "Qual a capital da França?", useGuidedMode: false });
    const res = await request(app).post("/api/chat").send({ sessionId: "g1", message: "E do Brasil?", useGuidedMode: false });

    expect(res.body.messages).toEqual(["[LLM]"]);
    const contents = llm.calls.at(-1)!.contents as Array<{ role: string }>;
    expect(contents.map((c) => c.role)).toEqual(["user", "model", "user"]);
  });

  it("modo geral sem LLM configurado retorna 503", async () => {
    const { app, llm } = buildTestApp();
    llm.available = false;
    llm.generate = async () => {
      const { LlmUnavailableError } = await import("../src/lib/errors.js");
      throw new LlmUnavailableError();
    };
    const res = await request(app).post("/api/chat").send({ message: "oi", useGuidedMode: false });
    expect(res.status).toBe(503);
    expect(res.body.error.code).toBe("LLM_UNAVAILABLE");
  });

  it.each([
    [{}, "VALIDATION_ERROR"],
    [{ message: "   " }, "VALIDATION_ERROR"],
    [{ message: "x".repeat(2001) }, "VALIDATION_ERROR"],
    [{ message: "oi", sessionId: "../../etc" }, "VALIDATION_ERROR"],
  ])("valida entrada %#", async (body, code) => {
    const { app } = buildTestApp();
    const res = await request(app).post("/api/chat").send(body);
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe(code);
  });

  it("retorna 400 para JSON malformado", async () => {
    const { app } = buildTestApp();
    const res = await request(app).post("/api/chat").set("Content-Type", "application/json").send("{oops");
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("INVALID_JSON");
  });

  it("retorna 409 em conflito de concorrência", async () => {
    const { app, repo } = buildTestApp();
    repo.saveTurn = async () => {
      throw new ConcurrencyError();
    };
    const res = await request(app).post("/api/chat").send({ message: "fui demitido" });
    expect(res.status).toBe(409);
  });

  it("aplica rate limit (antes o limiter nunca era registrado)", async () => {
    const { app } = buildTestApp({ RATE_LIMIT_MAX: "2" });
    await request(app).get("/api/chat/status/a");
    await request(app).get("/api/chat/status/a");
    const res = await request(app).get("/api/chat/status/a");
    expect(res.status).toBe(429);
  });
});

describe("status, reset e delete", () => {
  it("status de sessão inexistente", async () => {
    const { app } = buildTestApp();
    const res = await request(app).get("/api/chat/status/nada");
    expect(res.body).toMatchObject({ isActive: false, messageCount: 0, lastActivity: null });
  });

  it("reset volta para CONFIRMATION e delete apaga os dados", async () => {
    const { app } = buildTestApp();
    await request(app).post("/api/chat").send({ sessionId: "r1", message: "fui demitido" });

    const reset = await request(app).post("/api/chat/reset/r1");
    expect(reset.body.newStage).toBe("CONFIRMATION");
    expect((await request(app).get("/api/chat/status/r1")).body.currentStage).toBe("CONFIRMATION");

    expect((await request(app).delete("/api/chat/r1")).status).toBe(204);
    expect((await request(app).get("/api/chat/history/r1")).status).toBe(404);
    expect((await request(app).post("/api/chat/reset/r1")).status).toBe(404);
  });

  it("404 padronizado para rotas inexistentes", async () => {
    const { app } = buildTestApp();
    const res = await request(app).get("/nao-existe");
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe("NOT_FOUND");
  });
});

describe("toAlternatingHistory", () => {
  it("junta mensagens consecutivas do mesmo papel e remove 'model' inicial", () => {
    expect(
      toAlternatingHistory([
        { role: "model", content: "a" },
        { role: "user", content: "b" },
        { role: "model", content: "c" },
        { role: "model", content: "d" },
      ]),
    ).toEqual([
      { role: "user", content: "b" },
      { role: "model", content: "c\n\nd" },
    ]);
  });
});
