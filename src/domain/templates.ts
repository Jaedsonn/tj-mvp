import { PROBLEM_CATEGORIES } from "./knowledgeBase.js";
import type { ExtrajudicialOption, ProblemCategory } from "./types.js";

/**
 * Textos determinísticos. Listas, passos, custos e links nunca passam pelo LLM:
 * assim não há risco de o modelo "inventar" um prazo ou um link errado.
 * Também servem de fallback quando o Gemini falha ou não está configurado.
 */

export const DETAILS_QUESTION =
  "Esse caminho faz sentido para você? Responda **sim** para eu montar o passo a passo, ou **não** para ver as outras opções.";

export function empathyFallback(category: ProblemCategory): string {
  return `Entendi. Sinto muito que você esteja passando por isso. Pelo que você contou, é um caso de **${category.name}**, e existem caminhos para resolver, muitas vezes sem precisar de processo.`;
}

export function optionsList(category: ProblemCategory): string {
  const lines = category.extrajudicialOptions.map(
    (opt, i) => `${i + 1}. **${opt.name}**: ${opt.description}`,
  );
  return [
    "Estas são as opções para tentar resolver sem processo judicial:",
    "",
    ...lines,
    "",
    "Qual delas você quer conhecer melhor? Pode responder com o número.",
  ].join("\n");
}

export function invalidOptionChoice(category: ProblemCategory): string {
  return `Não consegui identificar qual opção você escolheu. 🙂\n\n${optionsList(category)}`;
}

export function categoryMenu(): string {
  const lines = PROBLEM_CATEGORIES.map((c, i) => `${i + 1}. **${c.name}**: ${c.description}`);
  return [
    "Quero te ajudar, mas ainda não entendi bem o tipo do problema.",
    "Você pode me contar com outras palavras o que aconteceu, ou escolher um dos assuntos abaixo:",
    "",
    ...lines,
  ].join("\n");
}

export function optionDetailsFallback(option: ExtrajudicialOption): string {
  const cost = option.costInfo ? ` Custo: ${option.costInfo}.` : "";
  return `**${option.name}**: ${option.description}. ${option.when}. Atendimento ${option.type}.${cost}`;
}

export function actionPlan(category: ProblemCategory, option: ExtrajudicialOption): string {
  const steps = option.steps.map((step, i) => `${i + 1}. ${step}`);
  const extras = [
    option.url ? `🔗 Link útil: ${option.url}` : null,
    option.costInfo ? `💰 Custo: ${option.costInfo}` : null,
  ].filter(Boolean);

  const judicial = category.judicialOptions.map(
    (j) => `• **${j.name}** (${j.description}): ${j.costInfo}${j.url ? `. ${j.url}` : ""}`,
  );

  return [
    `Aqui está o seu passo a passo para **${option.name}**:`,
    "",
    ...steps,
    ...(extras.length ? ["", ...extras] : []),
    "",
    "📌 Dica: guarde cópias de todos os documentos, protocolos e conversas.",
    ...(judicial.length
      ? ["", "Se não resolver por esse caminho, você ainda pode procurar a Justiça:", ...judicial]
      : []),
    "",
    "Se não puder pagar advogado, a **Defensoria Pública** atende de graça.",
  ].join("\n");
}

export const ACTION_PLAN_FOLLOW_UP =
  "Se quiser, posso mostrar as outras opções de novo, ou você pode me contar um novo problema. ✅";

export const CLOSING_MESSAGE =
  "Fico feliz em ajudar! Se surgir outra dúvida, é só mandar uma mensagem. Boa sorte! 💪";

export const DETAILS_QUESTION_FALLBACK =
  "Essa é uma boa dúvida, mas não tenho como confirmar esse detalhe com segurança. O órgão responsável pela opção escolhida pode te orientar melhor.";

export const DISCLAIMER =
  "_Estas são orientações gerais e não substituem a consulta a um advogado ou à Defensoria Pública._";
