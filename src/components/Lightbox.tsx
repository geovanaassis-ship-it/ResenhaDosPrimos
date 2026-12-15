"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";

export type LightboxPhoto = { id: string; url: string; caption: string | null };

/** Visualização ampliada com navegação por botões, teclado e gesto de deslizar. */
export function useLightbox(photos: LightboxPhoto[]) {
  const [index, setIndex] = useState<number | null>(null);
  const open = useCallback((i: number) => setIndex(i), []);
  const view = index == null ? null : (
    <LightboxView photos={photos} index={index} onChange={setIndex} onClose={() => setIndex(null)} />
  );
  return { open, view };
}

function LightboxView({
  photos, index, onChange, onClose,
}: { photos: LightboxPhoto[]; index: number; onChange: (i: number) => void; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const touchX = useRef<number | null>(null);
  const count = photos.length;
  const prev = useCallback(() => onChange((index - 1 + count) % count), [index, count, onChange]);
  const next = useCallback(() => onChange((index + 1) % count), [index, count, onChange]);

  useEffect(() => {
    ref.current?.showModal();
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") prev();
      if (e.key === "ArrowRight") next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [prev, next]);

  const photo = photos[index];
  if (!photo) return null;

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      className="m-0 h-dvh max-h-none w-screen max-w-none bg-[#1d241f] p-0 text-white backdrop:bg-black/80"
      aria-label="Foto ampliada"
    >
      <div
        className="relative flex h-full flex-col"
        onTouchStart={(e) => { touchX.current = e.touches[0].clientX; }}
        onTouchEnd={(e) => {
          if (touchX.current == null) return;
          const dx = e.changedTouches[0].clientX - touchX.current;
          if (Math.abs(dx) > 50) (dx > 0 ? prev : next)();
          touchX.current = null;
        }}
      >
        <div className="flex items-center justify-between px-4 py-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
          <p className="text-sm text-white/75 tabular-nums">{index + 1} de {count}</p>
          <button type="button" onClick={onClose} className="btn min-h-11 px-3 text-white hover:bg-white/10" aria-label="Fechar">
            <X size={24} />
          </button>
        </div>
        <div className="relative flex min-h-0 flex-1 items-center justify-center px-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photo.url} alt={photo.caption ?? "Foto"} className="max-h-full max-w-full rounded-lg object-contain" />
          {count > 1 ? (
            <>
              <button type="button" onClick={prev} aria-label="Foto anterior"
                className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-black/45 p-3 hover:bg-black/65">
                <ChevronLeft size={26} />
              </button>
              <button type="button" onClick={next} aria-label="Próxima foto"
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-black/45 p-3 hover:bg-black/65">
                <ChevronRight size={26} />
              </button>
            </>
          ) : null}
        </div>
        <p className="min-h-14 px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] text-center text-white/90">{photo.caption}</p>
      </div>
    </dialog>
  );
}
