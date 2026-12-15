"use client";

import { useRef, useState } from "react";
import { ImagePlus } from "lucide-react";
import { createClient } from "@supabase/supabase-js";
import { createUploadTarget, registerPhoto } from "@/app/actions";
import type { Option } from "@/lib/entities";

/** Reduz fotos grandes de celular (máx. 2000px, JPEG) antes do envio. */
async function shrink(file: File): Promise<Blob> {
  if (file.type === "image/gif" || !file.type.startsWith("image/")) return file;
  try {
    const bitmap = await createImageBitmap(file);
    const max = 2000;
    const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
    if (scale === 1 && file.size < 1_500_000) return file;
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob>((resolve) => canvas.toBlob((b) => resolve(b ?? file), "image/jpeg", 0.85));
  } catch {
    return file;
  }
}

/**
 * Envio de fotos: o servidor (após conferir a sessão da administradora) gera uma
 * URL assinada e o arquivo vai direto para o Supabase Storage.
 */
export function PhotoUploader({
  target, albums,
}: { target: "property_photos" | "gallery_photos"; albums?: Option[] }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [albumId, setAlbumId] = useState("");
  const [takenOn, setTakenOn] = useState("");

  async function handleFiles(files: FileList | null) {
    if (!files?.length) return;
    setError(null);
    const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
      auth: { persistSession: false },
    });
    const list = Array.from(files);
    try {
      for (let i = 0; i < list.length; i++) {
        setBusy(`Enviando ${i + 1} de ${list.length}…`);
        const blob = await shrink(list[i]);
        const type = blob.type || list[i].type;
        const t = await createUploadTarget(target === "property_photos" ? "chacara" : "galeria", type);
        if (!t.ok || !t.path || !t.token) throw new Error(t.error ?? "Falha ao preparar o envio.");
        const up = await supabase.storage.from("fotos").uploadToSignedUrl(t.path, t.token, blob, { contentType: type });
        if (up.error) throw new Error(up.error.message);
        const reg = await registerPhoto(target, { path: t.path, albumId: albumId || null, takenOn: takenOn || null });
        if (!reg.ok) throw new Error(reg.error);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(null);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div className="card-soft grid gap-3">
      {target === "gallery_photos" ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="up-album">Álbum</label>
            <select id="up-album" className="input" value={albumId} onChange={(e) => setAlbumId(e.target.value)}>
              <option value="">Sem álbum</option>
              {(albums ?? []).map((a) => <option key={a.value} value={a.value}>{a.label}</option>)}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="up-date">Data das fotos</label>
            <input id="up-date" type="date" className="input" value={takenOn} onChange={(e) => setTakenOn(e.target.value)} />
          </div>
        </div>
      ) : null}
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" className="btn-primary" disabled={!!busy} onClick={() => inputRef.current?.click()}>
          <ImagePlus size={18} /> {busy ?? "Enviar fotos"}
        </button>
        <span className="text-sm text-ink-soft">JPG, PNG, WEBP ou GIF. Pode escolher várias.</span>
      </div>
      <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif" multiple hidden
        onChange={(e) => handleFiles(e.target.files)} />
      {error ? <p role="alert" className="rounded-xl bg-alert-soft px-3 py-2 text-sm text-alert">{error}</p> : null}
    </div>
  );
}
