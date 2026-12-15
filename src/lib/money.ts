/**
 * Utilitários monetários. Todos os valores são inteiros em CENTAVOS.
 * Nunca usamos ponto flutuante para guardar ou somar dinheiro.
 */

/**
 * Divide `totalCents` em `parts` partes inteiras cuja soma é EXATAMENTE o total.
 * Os centavos que sobram da divisão são distribuídos, um a um, nas primeiras partes.
 * Ex.: splitCents(45425, 10) => [4543, 4543, 4543, 4543, 4543, 4542, 4542, 4542, 4542, 4542]
 */
export function splitCents(totalCents: number, parts: number): number[] {
  if (!Number.isInteger(totalCents) || totalCents < 0) {
    throw new Error("O total deve ser um número inteiro de centavos, maior ou igual a zero.");
  }
  if (!Number.isInteger(parts) || parts <= 0) {
    throw new Error("A quantidade de partes deve ser um inteiro positivo.");
  }
  const base = Math.floor(totalCents / parts);
  const remainder = totalCents - base * parts;
  return Array.from({ length: parts }, (_, i) => base + (i < remainder ? 1 : 0));
}

export function sumCents(values: Array<number | null | undefined>): number {
  return values.reduce<number>((acc, v) => acc + (v ?? 0), 0);
}

const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

export function formatBRL(cents: number | null | undefined): string {
  return brl.format((cents ?? 0) / 100).replace(/ /g, " ");
}

/**
 * Converte o texto digitado ("1.234,56", "1234.56", "R$ 45,43", "45") em centavos.
 * Retorna null para texto vazio e lança erro para texto inválido.
 */
export function parseBRLToCents(input: string | null | undefined): number | null {
  if (input == null) return null;
  let s = String(input).trim().replace(/R\$\s?/i, "").replace(/\s/g, "");
  if (s === "") return null;
  const negative = s.startsWith("-");
  if (negative) s = s.slice(1);

  const lastComma = s.lastIndexOf(",");
  const lastDot = s.lastIndexOf(".");
  let intPart: string;
  let decPart = "";
  if (lastComma > -1 && lastComma > lastDot) {
    // Formato brasileiro: 1.234,56
    intPart = s.slice(0, lastComma).replace(/\./g, "");
    decPart = s.slice(lastComma + 1);
  } else if (lastDot > -1 && lastComma === -1 && s.length - lastDot - 1 <= 2 && (s.match(/\./g) ?? []).length === 1) {
    // 1234.56 (ponto como decimal, até 2 casas)
    intPart = s.slice(0, lastDot);
    decPart = s.slice(lastDot + 1);
  } else {
    // 1.234 ou 1,234.56 (formato inglês) — remove separadores de milhar
    if (lastDot > lastComma && lastComma > -1) {
      intPart = s.slice(0, lastDot).replace(/,/g, "");
      decPart = s.slice(lastDot + 1);
    } else {
      intPart = s.replace(/[.,]/g, "");
    }
  }
  if (!/^\d*$/.test(intPart) || !/^\d*$/.test(decPart) || decPart.length > 2 || (intPart === "" && decPart === "")) {
    throw new Error(`Valor inválido: "${input}"`);
  }
  const cents = Number(intPart || "0") * 100 + Number((decPart + "00").slice(0, 2));
  if (!Number.isSafeInteger(cents)) throw new Error(`Valor muito grande: "${input}"`);
  return negative ? -cents : cents;
}

/** Converte centavos para o texto usado em campos de formulário ("1234,56"). */
export function centsToInput(cents: number | null | undefined): string {
  if (cents == null) return "";
  const negative = cents < 0;
  const abs = Math.abs(cents);
  const s = `${Math.floor(abs / 100)},${String(abs % 100).padStart(2, "0")}`;
  return negative ? `-${s}` : s;
}

/** Percentual arredondado a uma casa, protegido contra divisão por zero. */
export function percent(part: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((part / total) * 1000) / 10;
}
