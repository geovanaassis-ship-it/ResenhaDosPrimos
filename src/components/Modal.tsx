"use client";

import { useEffect, useRef } from "react";
import { X } from "lucide-react";

/** Janela modal acessível baseada em <dialog>. No celular abre como uma folha a partir de baixo. */
export function Modal({
  open, onClose, title, children,
}: { open: boolean; onClose: () => void; title: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => { if (e.target === ref.current) onClose(); }}
      className="m-0 mt-auto max-h-[92dvh] w-full max-w-none overflow-hidden rounded-t-3xl bg-offwhite p-0 text-ink backdrop:bg-ink/40 open:flex open:flex-col sm:m-auto sm:max-w-lg sm:rounded-3xl"
    >
      <div className="flex shrink-0 items-center justify-between gap-3 border-b border-line px-5 py-4">
        <h2 className="text-lg font-bold">{title}</h2>
        <button type="button" onClick={onClose} className="btn-ghost -mr-2 min-h-10 px-2" aria-label="Fechar">
          <X size={20} />
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4">{open ? children : null}</div>
    </dialog>
  );
}
