import { PROBLEM_CATEGORIES } from "./knowledgeBase.js";
import { containsTerm, normalize } from "./text.js";
import type { ProblemCategory } from "./types.js";

export interface Classification {
  category: ProblemCategory;
  score: number;
}

/**
 * Classifica por pontuação: cada keyword encontrada soma o número de palavras
 * que ela tem ("dano moral" vale 2, "dano" vale 1). Vence a maior pontuação.
 *
 * Antes, a primeira keyword encontrada decidia (ordem do array importava) e
 * qualquer texto sem match caía em "Danos Morais". Agora retornamos null e o
 * fluxo pergunta ao usuário em vez de chutar.
 */
export function classifyByKeywords(message: string): Classification | null {
  const text = normalize(message);
  let best: Classification | null = null;

  for (const category of PROBLEM_CATEGORIES) {
    let score = 0;
    for (const keyword of category.keywords) {
      if (containsTerm(text, keyword)) score += keyword.replace("*", "").split(/\s+/).length;
    }
    if (score > 0 && (!best || score > best.score)) best = { category, score };
  }
  return best;
}

/** Classificador assíncrono genérico: o fluxo não sabe se veio de keywords ou do LLM. */
export type CategoryClassifier = (message: string) => Promise<string | null>;
