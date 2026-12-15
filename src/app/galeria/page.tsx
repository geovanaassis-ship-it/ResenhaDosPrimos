import type { Metadata } from "next";
import Link from "next/link";
import { DeleteButton } from "@/components/DeleteButton";
import { EntityForm } from "@/components/EntityForm";
import { GalleryGrid } from "@/components/GalleryGrid";
import { AdminPhotoList } from "@/components/PhotoGrid";
import { PhotoUploader } from "@/components/PhotoUploader";
import { Empty, PageHeader } from "@/components/ui";
import { isAdmin } from "@/lib/auth";
import { getAlbums, getGalleryPhotos } from "@/lib/data";
import { formatDateShort } from "@/lib/dates";

export const metadata: Metadata = { title: "Galeria da família" };

export default async function GaleriaPage({ searchParams }: { searchParams: Promise<{ album?: string }> }) {
  const { album } = await searchParams;
  const [albums, photos, admin] = await Promise.all([getAlbums(), getGalleryPhotos(), isAdmin()]);
  const current = albums.find((a) => a.id === album) ?? null;
  const shown = current ? photos.filter((p) => p.album_id === current.id) : photos;
  const albumOptions = albums.map((a) => ({ value: a.id, label: a.name }));

  return (
    <div>
      <PageHeader
        title="Galeria da família"
        intro={current?.description ?? "Fotos e lembranças da Resenha dos Primos."}
        actions={admin ? <EntityForm entity="albums" label="Criar álbum" /> : null}
      />

      {albums.length > 0 ? (
        <nav aria-label="Álbuns" className="-mx-4 mb-5 flex gap-2 overflow-x-auto px-4 pb-2 sm:mx-0 sm:flex-wrap sm:px-0">
          <Link href="/galeria" className={`btn min-h-10 shrink-0 px-4 text-sm ${!current ? "bg-sage-dark text-white" : "border border-line bg-white"}`}>
            Todas ({photos.length})
          </Link>
          {albums.map((a) => (
            <Link key={a.id} href={`/galeria?album=${a.id}`}
              className={`btn min-h-10 shrink-0 px-4 text-sm ${current?.id === a.id ? "bg-sage-dark text-white" : "border border-line bg-white"}`}>
              {a.name} ({photos.filter((p) => p.album_id === a.id).length})
            </Link>
          ))}
        </nav>
      ) : null}

      {admin ? (
        <div className="mb-6 grid gap-3">
          <PhotoUploader target="gallery_photos" albums={albumOptions} />
          {current ? (
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className="text-ink-soft">Álbum “{current.name}”{current.album_date ? `, ${formatDateShort(current.album_date)}` : ""}:</span>
              <EntityForm entity="albums" id={current.id} values={current} variant="inline" label="Editar álbum" />
              <DeleteButton entity="albums" id={current.id} what={`o álbum "${current.name}" (as fotos continuam na galeria)`} compact={false} />
            </div>
          ) : null}
        </div>
      ) : null}

      {shown.length === 0 ? (
        <Empty>{current ? "Este álbum ainda não tem fotos." : "As fotos da viagem vão aparecer aqui."}</Empty>
      ) : (
        <GalleryGrid photos={shown} />
      )}

      {admin && shown.length > 0 ? <AdminPhotoList photos={shown} entity="gallery_photos" albumOptions={albumOptions} /> : null}
    </div>
  );
}
