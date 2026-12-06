import { containsTerm, normalize, tokenize } from "./text.js";
import type { ExtrajudicialOption } from "./types.js";

const ORDINALS: Record<string, number> = {
  primeira: 1, primeiro: 1, um: 1, uma: 1,
  segunda: 2, segundo: 2, dois: 2, duas: 2,
  terceira: 3, terceiro: 3, tres: 3,
  quarta: 4, quarto: 4, quatro: 4,
  quinta: 5, quinto: 5, cinco: 5,
};

/** Mensagens curtas como "2", "a 2", "quero a segunda", "opção 3". */
const MAX_TOKENS_FOR_BARE_NUMBER = 5;

/**
 * Extrai um índice (base 1) escolhido pelo usuário.
 * Bug antigo: qualquer número na frase era tratado como escolha
 * ("tenho 2 filhos" virava a opção 2). Agora só aceitamos número "solto"
 * em mensagens curtas, ou explicitamente após "opção"/"número".
 */
export function parseChoiceNumber(message: string): number | null {
  const text = normalize(message);

  const explicit = text.match(/(?:opcao|numero|n[º°o]?)\s*(\d{1,2})\b/);
  if (explicit?.[1]) return Number(explicit[1]);

  const tokens = tokenize(message);
  if (tokens.length === 0 || tokens.length > MAX_TOKENS_FOR_BARE_NUMBER) return null;

  const numbers = tokens.filter((t) => /^\d{1,2}$/.test(t));
  if (numbers.length === 1) return Number(numbers[0]);
  if (numbers.length > 1) return null;

  const ordinals = tokens.map((t) => ORDINALS[t]).filter((n): n is number => n !== undefined);
  return ordinals.length === 1 ? ordinals[0]! : null;
}

/**
 * Descobre qual opção (dentre as da categoria atual!) o usuário escolheu.
 * Bug antigo: o mapeamento por palavra-chave era global e podia devolver uma
 * opção que não existe na categoria (ex.: "Consumidor.gov.br" em Família),
 * levando a "não encontrei informações" ou a um crash.
 */
export function selectOption(
  message: string,
  options: readonly ExtrajudicialOption[],
): ExtrajudicialOption | null {
  const choice = parseChoiceNumber(message);
  if (choice !== null) return options[choice - 1] ?? null;

  const text = normalize(message);
  let best: { option: ExtrajudicialOption; length: number } | null = null;
  let ambiguous = false;

  for (const option of options) {
    const terms = [option.name, ...option.aliases];
    const longest = Math.max(0, ...terms.filter((t) => containsTerm(text, t)).map((t) => t.length));
    if (longest === 0) continue;
    if (!best || longest > best.length) {
      best = { option, length: longest };
      ambiguous = false;
    } else if (longest === best.length) {
      ambiguous = true;
    }
  }
  return best && !ambiguous ? best.option : null;
}

export type Confirmation = "yes" | "no" | "unclear";

const NEGATIVE_TERMS = [
  "nao", "nem", "negativo", "outra", "outras", "outro", "voltar", "volta", "deixa pra la",
];
const POSITIVE_TERMS = [
  "sim", "ok", "okay", "certo", "claro", "vamos", "bora", "pode ser", "pode sim", "beleza", "blz",
  "isso", "faz sentido", "parece bom", "perfeito", "otimo", "show", "fechado", "combinado",
  "com certeza", "concordo", "gostei", "s", "quero sim", "quero seguir", "seguir",
];
const STRONG_YES_FIRST_WORD = new Set(["sim", "s", "ok", "okay", "claro", "isso", "certo", "perfeito", "beleza", "fechado", "bora", "vamos"]);
const QUESTION_STARTERS = new Set(["como", "quanto", "quantos", "quantas", "onde", "qual", "quais", "quando", "porque", "por", "preciso", "posso", "e", "o", "tem", "existe", "da", "consigo"]);

/**
 * Interpreta respostas do tipo sim/não.
 * Bug antigo: usava substring, então "assim", "simples", "book" ou
 * "não sei se é ok" avançavam a conversa como "sim".
 *
 * Regras (em ordem):
 *  1. Primeira palavra decisiva: "sim, ..." => yes; "não, ..." => no.
 *  2. Pergunta ("?" ou começa com como/quanto/onde...) => unclear (vira dúvida).
 *  3. Negação tem prioridade sobre afirmação: "não faz sentido" => no.
 */
export function detectConfirmation(message: string): Confirmation {
  const text = normalize(message);
  const tokens = tokenize(message);
  const first = tokens[0] ?? "";

  if (containsTerm(text, "nao sei") || containsTerm(text, "nao entendi") || containsTerm(text, "talvez")) {
    return "unclear";
  }
  if (STRONG_YES_FIRST_WORD.has(first)) return "yes";
  if (first === "nao") return "no";
  if (text.includes("?") || QUESTION_STARTERS.has(first)) return "unclear";
  if (NEGATIVE_TERMS.some((t) => containsTerm(text, t))) return "no";
  if (POSITIVE_TERMS.some((t) => containsTerm(text, t))) return "yes";
  return "unclear";
}

const CLOSING_TERMS = ["obrigad*", "valeu", "agradeco", "tchau", "ate mais", "era isso", "so isso", "brigad*"];

/** "Obrigado!", "valeu, tchau" — mensagens curtas de despedida. */
export function isClosing(message: string): boolean {
  const text = normalize(message);
  return tokenize(message).length <= 6 && CLOSING_TERMS.some((t) => containsTerm(text, t));
}

const OTHER_OPTIONS_TERMS = ["outra opcao", "outras opcoes", "outro caminho", "ver as opcoes", "ver opcoes", "voltar", "opcoes"];

export function wantsOtherOptions(message: string): boolean {
  const text = normalize(message);
  return OTHER_OPTIONS_TERMS.some((t) => containsTerm(text, t));
}
