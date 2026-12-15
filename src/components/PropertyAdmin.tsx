"use client";

import { useState } from "react";
import { Link2, Pencil } from "lucide-react";
import { Modal } from "./Modal";
import { FormFields } from "./FormFields";
import { FormAction } from "./FormAction";
import { PhotoUploader } from "./PhotoUploader";
import { PROPERTY_FIELDS } from "@/lib/entities";
import { addPropertyPhotoByUrl, saveProperty } from "@/app/actions";
import type { Property } from "@/lib/types";

export function PropertyAdmin({ property }: { property: Property | null }) {
  const [editing, setEditing] = useState(false);
  const [linking, setLinking] = useState(false);
  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-primary" onClick={() => setEditing(true)}><Pencil size={17} /> Editar informações</button>
        <button type="button" className="btn-secondary" onClick={() => setLinking(true)}><Link2 size={17} /> Adicionar foto por link</button>
      </div>
      <PhotoUploader target="property_photos" />
      <Modal open={editing} onClose={() => setEditing(false)} title="Informações da chácara">
        <p className="mb-4 text-sm text-ink-soft">Preencha com os dados do anúncio. Campos vazios não aparecem para a família.</p>
        <FormAction action={saveProperty}>
          <FormFields fields={PROPERTY_FIELDS} values={(property ?? {}) as Record<string, string | null>} />
        </FormAction>
      </Modal>
      <Modal open={linking} onClose={() => setLinking(false)} title="Adicionar foto por link">
        <FormAction action={addPropertyPhotoByUrl} submitLabel="Adicionar foto">
          <div>
            <label className="label" htmlFor="ph-url">Link da imagem (https)</label>
            <input id="ph-url" name="url" className="input" required placeholder="https://…" />
            <p className="mt-1 text-xs text-ink-soft">No anúncio, abra a foto, toque e segure (ou clique com o botão direito) e copie o endereço da imagem.</p>
          </div>
          <div>
            <label className="label" htmlFor="ph-cap">Legenda</label>
            <input id="ph-cap" name="caption" className="input" />
          </div>
        </FormAction>
      </Modal>
    </div>
  );
}
