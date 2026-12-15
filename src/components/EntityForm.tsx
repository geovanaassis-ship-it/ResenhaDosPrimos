"use client";

import { useState, useTransition } from "react";
import { Pencil, Plus } from "lucide-react";
import { Modal } from "./Modal";
import { FormFields, type FieldValues } from "./FormFields";
import { ENTITIES, type EntityName, type Option } from "@/lib/entities";
import { saveRecord } from "@/app/actions";

/**
 * Botão + janela para criar ou editar um registro.
 * Só é exibido para a administradora (a página decide), e o servidor confere a sessão de novo.
 */
export function EntityForm({
  entity, id = null, values, dynamicOptions, label, variant = id ? "edit" : "add", title,
}: {
  entity: EntityName;
  id?: string | null;
  values?: FieldValues;
  dynamicOptions?: Record<string, Option[]>;
  label?: string;
  variant?: "add" | "edit" | "inline";
  title?: string;
}) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const config = ENTITIES[entity];
  const heading = title ?? (id ? `Editar ${config.label}` : `Adicionar ${config.label}`);

  function submit(form: FormData) {
    setError(null);
    start(async () => {
      const res = await saveRecord(entity, id, form);
      if (res.ok) setOpen(false);
      else setError(res.error ?? "Erro ao salvar.");
    });
  }

  return (
    <>
      {variant === "add" ? (
        <button type="button" className="btn-primary" onClick={() => setOpen(true)}>
          <Plus size={18} /> {label ?? `Adicionar ${config.label}`}
        </button>
      ) : variant === "inline" ? (
        <button type="button" className="btn-secondary min-h-9 px-3 text-sm" onClick={() => setOpen(true)}>
          {label ?? "Editar"}
        </button>
      ) : (
        <button type="button" className="btn-ghost min-h-9 px-2" onClick={() => setOpen(true)} aria-label={heading} title={heading}>
          <Pencil size={17} />
        </button>
      )}
      <Modal open={open} onClose={() => setOpen(false)} title={heading}>
        <form action={submit} className="grid gap-5">
          <FormFields fields={config.fields} values={values} dynamicOptions={dynamicOptions} />
          {error ? <p role="alert" className="rounded-xl bg-alert-soft px-3 py-2 text-sm text-alert">{error}</p> : null}
          <div className="flex justify-end gap-2">
            <button type="button" className="btn-secondary" onClick={() => setOpen(false)}>Cancelar</button>
            <button type="submit" className="btn-primary" disabled={pending}>{pending ? "Salvando…" : "Salvar"}</button>
          </div>
        </form>
      </Modal>
    </>
  );
}
