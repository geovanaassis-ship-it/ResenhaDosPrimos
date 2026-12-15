"use client";

import { useLightbox } from "./Lightbox";
import { formatDateLong } from "@/lib/dates";
import type { GalleryPhoto } from "@/lib/types";

/** Fotos agrupadas por data, com visualização ampliada. */
export function GalleryGrid({ photos }: { photos: GalleryPhoto[] }) {
  const { open, view } = useLightbox(photos);
  const groups: { date: string | null; items: { photo: GalleryPhoto; index: number }[] }[] = [];
  photos.forEach((photo, index) => {
    const last = groups[groups.length - 1];
    if (last && last.date === photo.taken_on) last.items.push({ photo, index });
    else groups.push({ date: photo.taken_on, items: [{ photo, index }] });
  });
  return (
    <div className="grid gap-6">
      {groups.map((g, gi) => (
        <section key={`${g.date}-${gi}`}>
          <h2 className="mb-2 font-semibold text-ink-soft">{g.date ? formatDateLong(g.date) : "Sem data"}</h2>
          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
            {g.items.map(({ photo, index }) => (
              <li key={photo.id}>
                <button type="button" onClick={() => open(index)} className="group block w-full overflow-hidden rounded-2xl bg-beige">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={photo.url} alt={photo.caption ?? "Foto da família"} loading="lazy"
                    className="aspect-square w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]" />
                </button>
                {photo.caption ? <p className="mt-1 line-clamp-2 px-1 text-sm text-ink-soft">{photo.caption}</p> : null}
              </li>
            ))}
          </ul>
        </section>
      ))}
      {view}
    </div>
  );
}
