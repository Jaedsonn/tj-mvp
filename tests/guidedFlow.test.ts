import { describe, expect, it } from "vitest";
import { advance, type FlowResult } from "../src/domain/guidedFlow.js";
import { INITIAL_STATE, type ConversationState } from "../src/domain/types.js";
import { keywordClassifier } from "./helpers.js";

const deps = { classify: keywordClassifier };
const allText = (r: FlowResult) => r.parts.map((p) => (p.kind === "text" ? p.text : p.fallback)).join("\n");

async function run(messages: string[], start: ConversationState = INITIAL_STATE) {
  let state = start;
  let last!: FlowResult;
  for (const m of messages) {
    last = await advance(state, m, deps);
    state = last.state;
  }
  return last;
}

describe("advance (fluxo guiado)", () => {
  it("percorre os 4 estágios no caminho feliz", async () => {
    const r1 = await run(["Meu banco está me cobrando uma taxa que nunca contratei"]);
    expect(r1.state).toEqual({ stage: "OPTIONS", data: { problemType: "dividas_consumo" } });
    expect(r1.parts[0]?.kind).toBe("llm");
    expect(allText(r1)).toContain("1. **PROCON**");

    const r2 = await advance(r1.state, "2", deps);
    expect(r2.state.stage).toBe("DETAILS");
    expect(r2.state.data.selectedOption).toBe("Consumidor.gov.br");

    const r3 = await advance(r2.state, "sim", deps);
    expect(r3.state.stage).toBe("ACTION_PLAN");
    expect(r3.needsUserInput).toBe(false);
    expect(allText(r3)).toContain("https://www.consumidor.gov.br");
    expect(allText(r3)).toContain("Juizado Especial Cível");
  });

  it("pede esclarecimento quando não identifica o problema e aceita escolha por número", async () => {
    const r1 = await run(["oi, tudo bem?"]);
    expect(r1.state).toEqual({ stage: "CONFIRMATION", data: { awaitingCategoryChoice: true } });
    const r2 = await advance(r1.state, "2", deps);
    expect(r2.state).toEqual({ stage: "OPTIONS", data: { problemType: "familia" } });
  });

  it("repete as opções quando a escolha é inválida", async () => {
    const r = await run(["fui demitido sem receber nada", "sei lá"]);
    expect(r.state.stage).toBe("OPTIONS");
    expect(allText(r)).toContain("Não consegui identificar");
  });

  it("em DETAILS: 'não' volta às opções, pergunta é respondida e é possível trocar de opção", async () => {
    const details = await run(["o vizinho faz barulho toda noite", "1"]);
    expect(details.state.data.selectedOption).toBe("Mediação comunitária");

    const back = await advance(details.state, "não, quero ver outras", deps);
    expect(back.state.stage).toBe("OPTIONS");

    const question = await advance(details.state, "quanto custa?", deps);
    expect(question.state).toEqual(details.state);
    expect(question.parts[0]?.kind).toBe("llm");

    const swap = await advance(details.state, "e o cartório?", deps);
    expect(swap.state.data.selectedOption).toBe("Notificação Extrajudicial");
  });

  it("depois do plano: agradecimento encerra e nova mensagem inicia novo atendimento", async () => {
    const plan = await run(["fui demitido", "1", "sim"]);
    const bye = await advance(plan.state, "obrigado!", deps);
    expect(allText(bye)).toContain("Fico feliz");

    const again = await advance(plan.state, "agora o vizinho está fazendo uma obra no meu muro", deps);
    expect(again.state).toEqual({ stage: "OPTIONS", data: { problemType: "questoes_vizinhanca" } });
  });

  it("recupera de estado inconsistente sem lançar exceção (antes: crash em toLowerCase de undefined)", async () => {
    const r = await advance({ stage: "ACTION_PLAN", data: {} }, "meu banco me cobrou errado", deps);
    expect(r.state.stage).toBe("OPTIONS");
    const r2 = await advance({ stage: "DETAILS", data: { problemType: "familia", selectedOption: "Inexistente" } }, "2", deps);
    expect(r2.state.stage).toBe("DETAILS");
  });
});
