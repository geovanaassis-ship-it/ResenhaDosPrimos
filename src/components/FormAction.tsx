"use client";

import { useActionState } from "react";
import type { ActionResult } from "@/app/actions";

/** Formulário completo (não modal) ligado a uma Server Action, com mensagem de retorno. */
export function FormAction({
  action, children, submitLabel = "Salvar", className = "grid gap-5",
}: {
  action: (prev: ActionResult | null, form: FormData) => Promise<ActionResult>;
  children: React.ReactNode;
  submitLabel?: string;
  className?: string;
}) {
  const [state, formAction, pending] = useActionState(action, null);
  return (
    <form action={formAction} className={className}>
      {children}
      {state?.error ? <p role="alert" className="rounded-xl bg-alert-soft px-3 py-2 text-sm text-alert">{state.error}</p> : null}
      {state?.ok && state.message ? <p role="status" className="rounded-xl bg-sage-light px-3 py-2 text-sm text-sage-dark">{state.message}</p> : null}
      <div>
        <button type="submit" className="btn-primary" disabled={pending}>{pending ? "Salvando…" : submitLabel}</button>
      </div>
    </form>
  );
}
