"use client";

import { useTransition } from "react";
import { Trash2 } from "lucide-react";
import { deleteRecord } from "@/app/actions";
import type { EntityName } from "@/lib/entities";

export function DeleteButton({ entity, id, what, compact = true }: { entity: EntityName; id: string; what: string; compact?: boolean }) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      className={compact ? "btn-ghost min-h-9 px-2 text-alert hover:bg-alert-soft" : "btn-danger"}
      aria-label={`Excluir ${what}`}
      title={`Excluir ${what}`}
      onClick={() => {
        if (!confirm(`Excluir ${what}? Essa ação não pode ser desfeita.`)) return;
        start(async () => {
          const res = await deleteRecord(entity, id);
          if (!res.ok) alert(res.error);
        });
      }}
    >
      <Trash2 size={17} />
      {compact ? null : pending ? "Excluindo…" : "Excluir"}
    </button>
  );
}
