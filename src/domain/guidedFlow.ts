import type { CategoryClassifier } from "./classifier.js";
import { isClosing, parseChoiceNumber, selectOption, detectConfirmation, wantsOtherOptions } from "./intent.js";
import { PROBLEM_CATEGORIES, getCategory, getOption } from "./knowledgeBase.js";
import * as prompts from "./prompts.js";
import * as t from "./templates.js";
import type { ConversationState, ExtrajudicialOption, ProblemCategory, Stage } from "./types.js";

/**
 * Uma parte da resposta: texto fixo, ou um pedido ao LLM com texto de reserva.
 * O fluxo NÃO chama o LLM; ele só descreve o que precisa ser gerado.
 * Isso deixa a máquina de estados pura (fácil de testar) e garante que a
 * conversa continua funcionando mesmo se o Gemini cair.
 */
export type ReplyPart =
  | { kind: "text"; text: string }
  | { kind: "llm"; prompt: string; fallback: string };

export interface FlowResult {
  state: ConversationState;
  parts: ReplyPart[];
  needsUserInput: boolean;
}

export interface FlowDeps {
  classify: CategoryClassifier;
}

const text = (value: string): ReplyPart => ({ kind: "text", text: value });
const llm = (prompt: string, fallback: string): ReplyPart => ({ kind: "llm", prompt, fallback });

function result(stage: Stage, data: ConversationState["data"], parts: ReplyPart[]): FlowResult {
  return { state: { stage, data }, parts, needsUserInput: stage !== "ACTION_PLAN" };
}

// ---------------------------------------------------------------------------
// Transições reutilizáveis
// ---------------------------------------------------------------------------

function showOptions(category: ProblemCategory, intro: ReplyPart[] = []): FlowResult {
  return result("OPTIONS", { problemType: category.id }, [...intro, text(t.optionsList(category))]);
}

function showDetails(category: ProblemCategory, option: ExtrajudicialOption): FlowResult {
  return result("DETAILS", { problemType: category.id, selectedOption: option.name }, [
    llm(prompts.explainOptionPrompt(option, category), t.optionDetailsFallback(option)),
    text(t.DETAILS_QUESTION),
  ]);
}

function showActionPlan(category: ProblemCategory, option: ExtrajudicialOption): FlowResult {
  return result("ACTION_PLAN", { problemType: category.id, selectedOption: option.name }, [
    text(t.actionPlan(category, option)),
    text(t.DISCLAIMER),
    text(t.ACTION_PLAN_FOLLOW_UP),
  ]);
}

async function startFromProblem(message: string, deps: FlowDeps): Promise<FlowResult> {
  const categoryId = await deps.classify(message);
  const category = getCategory(categoryId ?? undefined);

  if (!category) {
    return result("CONFIRMATION", { awaitingCategoryChoice: true }, [text(t.categoryMenu())]);
  }
  return showOptions(category, [llm(prompts.empathyPrompt(message, category), t.empathyFallback(category))]);
}

// ---------------------------------------------------------------------------
// Handlers por estágio
// ---------------------------------------------------------------------------

async function onConfirmation(state: ConversationState, message: string, deps: FlowDeps): Promise<FlowResult> {
  if (state.data.awaitingCategoryChoice) {
    const choice = parseChoiceNumber(message);
    const picked = choice !== null ? PROBLEM_CATEGORIES[choice - 1] : undefined;
    if (picked) {
      return showOptions(picked, [text(`Certo, vamos falar sobre **${picked.name}**.`)]);
    }
  }
  return startFromProblem(message, deps);
}

function onOptions(category: ProblemCategory, message: string): FlowResult {
  const option = selectOption(message, category.extrajudicialOptions);
  return option ? showDetails(category, option) : result("OPTIONS", { problemType: category.id }, [
    text(t.invalidOptionChoice(category)),
  ]);
}

function onDetails(category: ProblemCategory, option: ExtrajudicialOption, message: string): FlowResult {
  const confirmation = detectConfirmation(message);
  if (confirmation === "yes") return showActionPlan(category, option);

  // O usuário pode trocar de opção direto: "e o procon?", "prefiro o cejusc"
  const other = selectOption(message, category.extrajudicialOptions);
  if (other && other.name !== option.name) return showDetails(category, other);

  switch (confirmation) {
    case "no":
      return showOptions(category, [text("Sem problemas! Vamos ver as outras opções.")]);
    case "unclear":
      // Bug antigo: qualquer resposta que não fosse "sim" regerava a MESMA
      // explicação. Agora tratamos como dúvida e respondemos a pergunta.
      return result("DETAILS", { problemType: category.id, selectedOption: option.name }, [
        llm(prompts.answerQuestionPrompt(message, option, category), t.DETAILS_QUESTION_FALLBACK),
        text(t.DETAILS_QUESTION),
      ]);
  }
}

async function onActionPlan(category: ProblemCategory, message: string, deps: FlowDeps): Promise<FlowResult> {
  if (isClosing(message)) {
    return result("ACTION_PLAN", { problemType: category.id }, [text(t.CLOSING_MESSAGE)]);
  }
  if (wantsOtherOptions(message)) {
    return showOptions(category);
  }
  // Bug antigo: depois do plano a conversa "travava" para sempre em ACTION_PLAN.
  // Agora uma nova mensagem é tratada como um novo problema.
  return startFromProblem(message, deps);
}

/**
 * Avança a conversa guiada um passo.
 *
 * CONFIRMATION -> (classifica o problema) -> OPTIONS -> (escolhe opção) -> DETAILS
 *   -> (confirma) -> ACTION_PLAN -> (novo problema) -> ...
 *
 * Estados inconsistentes (ex.: categoria removida da base) voltam ao início
 * em vez de lançar exceção.
 */
export async function advance(state: ConversationState, message: string, deps: FlowDeps): Promise<FlowResult> {
  const category = getCategory(state.data.problemType);

  switch (state.stage) {
    case "CONFIRMATION":
      return onConfirmation(state, message, deps);

    case "OPTIONS":
      return category ? onOptions(category, message) : startFromProblem(message, deps);

    case "DETAILS": {
      const option = getOption(state.data.problemType, state.data.selectedOption);
      if (category && option) return onDetails(category, option, message);
      return category ? onOptions(category, message) : startFromProblem(message, deps);
    }

    case "ACTION_PLAN":
      return category ? onActionPlan(category, message, deps) : startFromProblem(message, deps);
  }
}
