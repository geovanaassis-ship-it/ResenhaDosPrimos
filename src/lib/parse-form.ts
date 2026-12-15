import { parseBRLToCents } from "./money";
import type { Field } from "./entities";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export class ValidationError extends Error {}

function isValidDate(s: string) {
  if (!DATE_RE.test(s)) return false;
  const d = new Date(`${s}T12:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

/**
 * Converte e valida os valores de um FormData segundo a lista de campos.
 * Campos desconhecidos são ignorados (impede gravar colunas não previstas).
 */
export function parseFields(fields: Field[], form: FormData): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const f of fields) {
    const raw = form.get(f.name);
    const text = typeof raw === "string" ? raw.trim() : "";
    if (text.length > 5000) throw new ValidationError(`${f.label}: texto muito longo.`);

    if (f.type === "checkbox") {
      out[f.name] = raw === "on" || raw === "true";
      continue;
    }
    if (text === "") {
      if (f.required) throw new ValidationError(`Preencha o campo "${f.label}".`);
      out[f.name] = null;
      continue;
    }

    switch (f.type) {
      case "int": {
        if (!/^-?\d+$/.test(text)) throw new ValidationError(`${f.label}: informe um número inteiro.`);
        const n = Number(text);
        if (f.min != null && n < f.min) throw new ValidationError(`${f.label}: o mínimo é ${f.min}.`);
        if (f.max != null && n > f.max) throw new ValidationError(`${f.label}: o máximo é ${f.max}.`);
        out[f.name] = n;
        break;
      }
      case "decimal": {
        const n = Number(text.replace(",", "."));
        if (!Number.isFinite(n) || n < 0) throw new ValidationError(`${f.label}: número inválido.`);
        out[f.name] = n;
        break;
      }
      case "money": {
        let cents: number | null;
        try {
          cents = parseBRLToCents(text);
        } catch {
          throw new ValidationError(`${f.label}: valor inválido. Use o formato 1.234,56.`);
        }
        if (cents != null && cents < 0) throw new ValidationError(`${f.label}: o valor não pode ser negativo.`);
        out[f.name] = cents;
        break;
      }
      case "date":
        if (!isValidDate(text)) throw new ValidationError(`${f.label}: data inválida.`);
        out[f.name] = text;
        break;
      case "select":
        if (f.options) {
          if (!f.options.some((o) => o.value === text)) throw new ValidationError(`${f.label}: opção inválida.`);
        } else if (f.dynamicOptions === "uuid" && !UUID_RE.test(text)) {
          throw new ValidationError(`${f.label}: opção inválida.`);
        } else if (f.dynamicOptions === "date" && !isValidDate(text)) {
          throw new ValidationError(`${f.label}: data inválida.`);
        }
        out[f.name] = text;
        break;
      case "hidden":
        out[f.name] = text;
        break;
      default:
        out[f.name] = text;
    }
  }
  return out;
}

export function isUuid(s: unknown): s is string {
  return typeof s === "string" && UUID_RE.test(s);
}

export function isIsoDate(s: unknown): s is string {
  return typeof s === "string" && isValidDate(s);
}
