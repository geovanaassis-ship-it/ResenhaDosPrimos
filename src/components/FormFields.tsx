"use client";

import type { Field, Option } from "@/lib/entities";
import { centsToInput } from "@/lib/money";

export type FieldValues = Record<string, string | number | boolean | null | undefined>;

function initialText(f: Field, v: FieldValues[string]): string {
  if (v == null) return "";
  if (f.type === "money") return centsToInput(Number(v));
  return String(v);
}

/** Renderiza os campos de um formulário a partir da descrição em lib/entities.ts. */
export function FormFields({
  fields, values = {}, dynamicOptions = {},
}: { fields: Field[]; values?: FieldValues; dynamicOptions?: Record<string, Option[]> }) {
  return (
    <div className="grid gap-4">
      {fields.map((f) => {
        const id = `f-${f.name}`;
        const v = values[f.name];
        if (f.type === "hidden") return <input key={f.name} type="hidden" name={f.name} value={initialText(f, v)} />;
        if (f.type === "checkbox") {
          return (
            <label key={f.name} className="flex min-h-11 items-center gap-3 rounded-xl border border-line bg-white px-3">
              <input type="checkbox" name={f.name} defaultChecked={v == null ? true : Boolean(v)} className="size-5 accent-sage-dark" />
              <span className="text-sm font-semibold">{f.label}</span>
            </label>
          );
        }
        const options = f.options ?? dynamicOptions[f.name];
        return (
          <div key={f.name}>
            <label htmlFor={id} className="label">
              {f.label}
              {f.required ? <span className="text-alert"> *</span> : null}
            </label>
            {f.type === "textarea" ? (
              <textarea id={id} name={f.name} defaultValue={initialText(f, v)} rows={3} className="input" placeholder={f.placeholder} />
            ) : f.type === "select" ? (
              <select id={id} name={f.name} defaultValue={initialText(f, v)} required={f.required} className="input">
                {!f.required || v == null ? <option value="">{f.required ? "Selecione…" : "—"}</option> : null}
                {(options ?? []).map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            ) : (
              <>
                <input
                  id={id}
                  name={f.name}
                  defaultValue={initialText(f, v)}
                  required={f.required}
                  placeholder={f.placeholder}
                  list={f.suggestions ? `${id}-list` : undefined}
                  className="input"
                  type={f.type === "date" ? "date" : "text"}
                  inputMode={f.type === "money" || f.type === "decimal" ? "decimal" : f.type === "int" ? "numeric" : undefined}
                  autoComplete="off"
                />
                {f.suggestions ? (
                  <datalist id={`${id}-list`}>
                    {f.suggestions.map((s) => <option key={s} value={s} />)}
                  </datalist>
                ) : null}
              </>
            )}
            {f.help ? <p className="mt-1 text-xs text-ink-soft">{f.help}</p> : null}
          </div>
        );
      })}
    </div>
  );
}
