/** Minúsculas, sem acentos e com espaços normalizados: "Pensão  Alimentícia" -> "pensao alimenticia". */
export function normalize(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

/** Quebra em palavras (letras/números), já normalizadas. */
export function tokenize(text: string): string[] {
  return normalize(text).match(/[a-z0-9º]+/g) ?? [];
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Verifica se `term` aparece em `text` como palavra/expressão inteira.
 * Evita falsos positivos de substring: "pai" não casa com "país", "sim" não casa com "assim".
 * Termos terminados em "*" funcionam como prefixo: "cobr*" casa com "cobrança", "cobrando".
 */
export function containsTerm(normalizedText: string, term: string): boolean {
  const isPrefix = term.endsWith("*");
  const core = escapeRegExp(normalize(isPrefix ? term.slice(0, -1) : term)).replace(/ /g, "\\s+");
  const pattern = isPrefix ? `(?<![a-z0-9])${core}` : `(?<![a-z0-9])${core}(?![a-z0-9])`;
  return new RegExp(pattern).test(normalizedText);
}
