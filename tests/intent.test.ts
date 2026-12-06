import { describe, expect, it } from "vitest";
import { classifyByKeywords } from "../src/domain/classifier.js";
import { detectConfirmation, isClosing, parseChoiceNumber, selectOption } from "../src/domain/intent.js";
import { getOptions } from "../src/domain/knowledgeBase.js";
import { containsTerm, normalize } from "../src/domain/text.js";

describe("text", () => {
  it("remove acentos e casa palavra inteira", () => {
    expect(normalize("  Pensão   Alimentícia ")).toBe("pensao alimenticia");
    expect(containsTerm("moro em outro pais", "pai")).toBe(false);
    expect(containsTerm("meu pai nao paga", "pai")).toBe(true);
    expect(containsTerm("estao me cobrando", "cobr*")).toBe(true);
  });
});

describe("classifyByKeywords", () => {
  it.each([
    ["Meu banco está me cobrando uma taxa que nunca contratei", "dividas_consumo"],
    ["Fui demitido e não recebi a rescisão nem o FGTS", "questoes_trabalhistas"],
    ["O pai do meu filho não paga a pensão", "familia"],
    ["O vizinho coloca som alto toda madrugada", "questoes_vizinhanca"],
    ["Bateram no meu carro e o motorista fugiu", "acidentes_transito"],
    ["Meu nome está sujo no Serasa sem motivo", "dividas_consumo"],
    ["Fui humilhado na frente de todos", "danos_morais"],
    ["Meu filho comprou um celular com defeito e a loja não troca", "dividas_consumo"],
  ])("%s -> %s", (msg, expected) => {
    expect(classifyByKeywords(msg)?.category.id).toBe(expected);
  });

  it("retorna null para mensagens fora do escopo (antes caía em Danos Morais)", () => {
    expect(classifyByKeywords("Qual é a capital da França?")).toBeNull();
    expect(classifyByKeywords("Moro em outro país")).toBeNull();
  });
});

describe("parseChoiceNumber", () => {
  it.each([
    ["2", 2], ["a 2", 2], ["quero a segunda", 2], ["opção 3", 3], ["Opcao 1 por favor, acho melhor", 1], ["1.", 1],
  ])("%s -> %s", (msg, n) => expect(parseChoiceNumber(msg)).toBe(n));

  it("ignora números no meio de frases longas (antes 'tenho 2 filhos' virava opção 2)", () => {
    expect(parseChoiceNumber("tenho 2 filhos e ele não paga a pensão faz meses")).toBeNull();
  });
});

describe("selectOption", () => {
  const consumo = getOptions("dividas_consumo");
  const familia = getOptions("familia");

  it("seleciona por número e por nome", () => {
    expect(selectOption("1", consumo)?.name).toBe("PROCON");
    expect(selectOption("quero ir no procon", consumo)?.name).toBe("PROCON");
    expect(selectOption("pelo consumidor.gov.br", consumo)?.name).toBe("Consumidor.gov.br");
  });

  it("só retorna opções da categoria atual", () => {
    expect(selectOption("procon", familia)).toBeNull();
    expect(selectOption("9", consumo)).toBeNull();
  });
});

describe("detectConfirmation", () => {
  it.each([
    ["sim", "yes"], ["Sim, faz sentido", "yes"], ["ok", "yes"], ["pode ser", "yes"], ["beleza, vamos", "yes"],
    ["não", "no"], ["não faz sentido", "no"], ["prefiro outra", "no"],
    ["assim não dá", "no"], ["não sei", "unclear"], ["quanto custa?", "unclear"],
    ["pode me explicar melhor?", "unclear"], ["simplesmente não entendi", "unclear"], ["é de graça", "unclear"],
  ] as const)("%s -> %s", (msg, expected) => expect(detectConfirmation(msg)).toBe(expected));
});

describe("isClosing", () => {
  it("reconhece despedidas curtas", () => {
    expect(isClosing("Muito obrigada!")).toBe(true);
    expect(isClosing("valeu")).toBe(true);
    expect(isClosing("obrigado, mas agora meu chefe também não paga minhas horas extras")).toBe(false);
  });
});
