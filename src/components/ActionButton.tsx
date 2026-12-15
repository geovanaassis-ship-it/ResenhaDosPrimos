"use client";

import { useTransition } from "react";
import type { ActionResult } from "@/app/actions";

/** Botão que executa uma Server Action já vinculada (ex.: definir cenário oficial). */
export function ActionButton({
  action, children, className = "btn-secondary", confirmText, pendingText = "Salvando…",
}: {
  action: () => Promise<ActionResult>;
  children: React.ReactNode;
  className?: string;
  confirmText?: string;
  pendingText?: string;
}) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      className={className}
      disabled={pending}
      onClick={() => {
        if (confirmText && !confirm(confirmText)) return;
        start(async () => {
          const res = await action();
          if (!res.ok) alert(res.error);
        });
      }}
    >
      {pending ? pendingText : children}
    </button>
  );
}
