import pg from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { runMigrations } from "../src/db/migrate.js";
import { ConcurrencyError } from "../src/lib/errors.js";
import { PostgresConversationRepository } from "../src/repositories/postgresConversationRepository.js";

const url = process.env.TEST_DATABASE_URL;

// Rode com: TEST_DATABASE_URL=postgres://postgres:postgres@localhost:5432/tj_chat_test npm test
describe.skipIf(!url)("PostgresConversationRepository (integração)", () => {
  let pool: pg.Pool;
  let repo: PostgresConversationRepository;

  beforeAll(async () => {
    pool = new pg.Pool({ connectionString: url });
    await pool.query("DROP TABLE IF EXISTS messages, conversations, schema_migrations");
    await runMigrations(pool);
    await runMigrations(pool); // idempotente
    repo = new PostgresConversationRepository(pool);
  });

  afterAll(async () => {
    await pool?.end();
  });

  it("getOrCreate é idempotente e seguro sob concorrência", async () => {
    const results = await Promise.all(Array.from({ length: 10 }, () => repo.getOrCreate("concurrent")));
    expect(new Set(results.map((r) => r.id)).size).toBe(1);
  });

  it("saveTurn grava estado + mensagens em ordem e incrementa a versão", async () => {
    const conv = await repo.getOrCreate("turn");
    const saved = await repo.saveTurn(conv, { stage: "OPTIONS", data: { problemType: "familia" } }, [
      { role: "user", content: "a" },
      { role: "model", content: "b" },
      { role: "model", content: "c" },
    ]);
    expect(saved.version).toBe(conv.version + 1);
    expect(saved.state).toEqual({ stage: "OPTIONS", data: { problemType: "familia" } });
    expect((await repo.getMessages(conv.id)).map((m) => m.content)).toEqual(["a", "b", "c"]);
    expect((await repo.getMessages(conv.id, 2)).map((m) => m.content)).toEqual(["b", "c"]);
    expect(await repo.countMessages(conv.id)).toBe(3);
  });

  it("lock otimista: segunda escrita com versão antiga falha e não grava mensagens", async () => {
    const conv = await repo.getOrCreate("race");
    await repo.saveTurn(conv, { stage: "OPTIONS", data: {} }, [{ role: "user", content: "1" }]);
    await expect(
      repo.saveTurn(conv, { stage: "DETAILS", data: {} }, [{ role: "user", content: "2" }]),
    ).rejects.toBeInstanceOf(ConcurrencyError);
    expect(await repo.countMessages(conv.id)).toBe(1);
  });

  it("estado corrompido no banco volta ao inicial", async () => {
    const conv = await repo.getOrCreate("corrupt");
    await pool.query("UPDATE conversations SET current_node = 'XYZ' WHERE id = $1", [conv.id]);
    expect((await repo.findBySessionId("corrupt"))?.state.stage).toBe("CONFIRMATION");
  });

  it("reset e delete (com cascade nas mensagens)", async () => {
    const conv = await repo.getOrCreate("del");
    await repo.saveTurn(conv, { stage: "DETAILS", data: {} }, [{ role: "user", content: "x" }]);
    expect((await repo.resetState("del"))?.state.stage).toBe("CONFIRMATION");
    expect(await repo.delete("del")).toBe(true);
    expect(await repo.delete("del")).toBe(false);
    const { rows } = await pool.query("SELECT count(*)::int AS n FROM messages WHERE conversation_id = $1", [conv.id]);
    expect(rows[0].n).toBe(0);
  });
});
