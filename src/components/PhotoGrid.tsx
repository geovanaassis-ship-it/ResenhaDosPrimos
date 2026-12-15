"use client";

import { Star } from "lucide-react";
import { useLightbox, type LightboxPhoto } from "./Lightbox";
import { DeleteButton } from "./DeleteButton";
import { EntityForm } from "./EntityForm";
import { ActionButton } from "./ActionButton";
import { setCoverPhoto } from "@/app/actions";
import type { Option } from "@/lib/entities";

type GridPhoto = LightboxPhoto & {
  is_cover?: boolean;
  sort_order?: number;
  album_id?: string | null;
  taken_on?: string | null;
};

/** Galeria em destaque da chácara: foto principal grande + miniaturas. */
export function FeaturedGallery({ photos, admin }: { photos: GridPhoto[]; admin: boolean }) {
  const { open, view } = useLightbox(photos);
  if (photos.length === 0) return null;
  const [main, ...rest] = photos;
  return (
    <div>
      <div className="grid gap-2 sm:grid-cols-4 sm:grid-rows-2">
        <button type="button" onClick={() => open(0)} className="group relative overflow-hidden rounded-3xl sm:col-span-2 sm:row-span-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={main.url} alt={main.caption ?? "Foto principal da chácara"} className="aspect-[4/3] h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]" />
        </button>
        {rest.slice(0, 4).map((p, i) => (
          <button key={p.id} type="button" onClick={() => open(i + 1)} className="group relative hidden overflow-hidden rounded-2xl sm:block">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p.url} alt={p.caption ?? "Foto da chácara"} loading="lazy" className="aspect-[4/3] h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]" />
            {i === 3 && rest.length > 4 ? (
              <span className="absolute inset-0 flex items-center justify-center bg-ink/45 text-lg font-semibold text-white">+{rest.length - 4} fotos</span>
            ) : null}
          </button>
        ))}
      </div>
      {/* Celular: carrossel horizontal das demais fotos */}
      {rest.length > 0 ? (
        <div className="-mx-4 mt-2 flex snap-x gap-2 overflow-x-auto px-4 pb-1 sm:hidden">
          {rest.map((p, i) => (
            <button key={p.id} type="button" onClick={() => open(i + 1)} className="w-40 shrink-0 snap-start overflow-hidden rounded-2xl">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.url} alt={p.caption ?? "Foto da chácara"} loading="lazy" className="aspect-[4/3] w-full object-cover" />
            </button>
          ))}
        </div>
      ) : null}
      <p className="mt-2 text-sm text-ink-soft">Toque em uma foto para ampliar. {photos.length} {photos.length === 1 ? "foto" : "fotos"}.</p>
      {admin ? <AdminPhotoList photos={photos} entity="property_photos" /> : null}
      {view}
    </div>
  );
}

/** Lista de gerenciamento (somente administradora). */
export function AdminPhotoList({
  photos, entity, albumOptions,
}: { photos: GridPhoto[]; entity: "property_photos" | "gallery_photos"; albumOptions?: Option[] }) {
  return (
    <details className="card mt-4">
      <summary className="cursor-pointer font-semibold text-sage-dark">Gerenciar fotos ({photos.length})</summary>
      <ul className="mt-3 grid gap-2">
        {photos.map((p) => (
          <li key={p.id} className="flex items-center gap-3 rounded-xl border border-line p-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p.url} alt="" className="size-14 shrink-0 rounded-lg object-cover" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm">{p.caption || <span className="text-ink-soft">Sem legenda</span>}</p>
              {p.is_cover ? <p className="text-xs font-semibold text-sage-dark">Foto principal</p> : null}
            </div>
            {entity === "property_photos" && !p.is_cover ? (
              <ActionButton action={() => setCoverPhoto(p.id)} className="btn-ghost min-h-9 px-2" pendingText="…">
                <Star size={17} aria-label="Definir como principal" />
              </ActionButton>
            ) : null}
            <EntityForm
              entity={entity}
              id={p.id}
              values={{ caption: p.caption, sort_order: p.sort_order, album_id: p.album_id, taken_on: p.taken_on }}
              dynamicOptions={albumOptions ? { album_id: albumOptions } : undefined}
            />
            <DeleteButton entity={entity} id={p.id} what="esta foto" />
          </li>
        ))}
      </ul>
    </details>
  );
}
