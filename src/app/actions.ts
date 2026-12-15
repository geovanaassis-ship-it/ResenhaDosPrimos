"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { randomUUID } from "node:crypto";
import { del, put } from "@vercel/blob";
import { checkPassword, createSession, destroySession, requireAdmin, UnauthorizedError } from "@/lib/auth";
import { deleteRow, insertRow, query, queryOne, transaction, updateRow, upsertRow } from "@/lib/db";
import { ENTITIES, PROPERTY_FIELDS, SETTINGS_FIELDS, type EntityName } from "@/lib/entities";
import { isIsoDate, isUuid, parseFields, ValidationError } from "@/lib/parse-form";
import { loadFinance } from "@/lib/data";
import { todayISO } from "@/lib/dates";

export type ActionResult = { ok: boolean; error?: string; message?: string };

function fail(e: unknown): ActionResult {
  if (e instanceof ValidationError || e instanceof UnauthorizedError) return { ok: false, error: e.message };
  console.error(e);
  return { ok: false, error: "Não foi possível salvar. Tente de novo em instantes." };
}

function refreshAll() {
  revalidatePath("/", "layout");
}

function assertEntity(name: string): asserts name is EntityName {
  if (!Object.prototype.hasOwnProperty.call(ENTITIES, name)) throw new ValidationError("Tipo de registro inválido.");
}

// ---------------------------------------------------------------------
// Login / logout
// ---------------------------------------------------------------------

export async function login(_prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  const password = String(form.get("password") ?? "");
  const h = await headers();
  const clientKey = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "local";
  const result = await checkPassword(password, clientKey);
  if (result === "unconfigured") {
    return { ok: false, error: "A senha administrativa ainda não foi configurada no servidor (variável ADMIN_PASSWORD)." };
  }
  if (result === "blocked") return { ok: false, error: "Muitas tentativas. Aguarde 15 minutos e tente novamente." };
  if (result === "invalid") return { ok: false, error: "Senha incorreta." };
  await createSession();
  refreshAll();
  redirect("/admin");
}

export async function logout(): Promise<void> {
  await destroySession();
  refreshAll();
  redirect("/");
}

// ---------------------------------------------------------------------
// CRUD genérico (colunas sempre da lista branca em lib/entities.ts)
// ---------------------------------------------------------------------

export async function saveRecord(entity: string, id: string | null, form: FormData): Promise<ActionResult> {
  try {
    await requireAdmin();
    assertEntity(entity);
    const config = ENTITIES[entity];
    const values = parseFields(config.fields, form);
    if ("sort_order" in values && values.sort_order === null) {
      if (entity === "participants") delete values.sort_order;
      else values.sort_order = 0;
    }

    if (config.key) {
      await upsertRow(entity, config.key, values);
    } else if (id) {
      if (!isUuid(id)) throw new ValidationError("Registro inválido.");
      const n = await updateRow(entity, "id", id, values);
      if (n === 0) throw new ValidationError("Registro não encontrado. Recarregue a página.");
    } else {
      if (entity === "participants" && values.sort_order == null) {
        const row = await queryOne<{ n: number }>("select coalesce(max(sort_order), 0) + 1 as n from participants");
        values.sort_order = row?.n ?? 1;
      }
      await insertRow(entity, values);
    }
    refreshAll();
    return { ok: true, message: "Salvo!" };
  } catch (e) {
    return fail(e);
  }
}

export async function deleteRecord(entity: string, id: string): Promise<ActionResult> {
  try {
    await requireAdmin();
    assertEntity(entity);
    const key = ENTITIES[entity].key ?? "id";
    if (key === "id" && !isUuid(id)) throw new ValidationError("Registro inválido.");
    if (key === "day" && !isIsoDate(id)) throw new ValidationError("Registro inválido.");

    // Fotos: apaga também o arquivo no Vercel Blob.
    if (entity === "gallery_photos" || entity === "property_photos") {
      const row = await queryOne<{ url: string; storage_path: string | null }>(
        `select url, storage_path from ${entity} where id = $1`, [id],
      );
      if (row?.storage_path) {
        await del(row.url).catch((e) => console.error("Falha ao apagar arquivo do Blob", e));
      }
    }
    await deleteRow(entity, key, id);
    refreshAll();
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

// ---------------------------------------------------------------------
// Configurações da viagem e da chácara
// ---------------------------------------------------------------------

export async function saveSettings(_prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  try {
    await requireAdmin();
    const values = parseFields(SETTINGS_FIELDS, form);
    if ((values.end_date as string) < (values.start_date as string)) {
      throw new ValidationError("A data de término deve ser depois da data de início.");
    }
    await updateRow("trip_settings", "id", 1, values);
    refreshAll();
    return { ok: true, message: "Informações da viagem salvas." };
  } catch (e) {
    return fail(e);
  }
}

export async function saveProperty(_prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  try {
    await requireAdmin();
    const values = parseFields(PROPERTY_FIELDS, form);
    if (values.airbnb_url && !/^https:\/\/(www\.)?airbnb\.[a-z.]+\//i.test(String(values.airbnb_url))) {
      throw new ValidationError("O link do anúncio deve ser um endereço https do Airbnb.");
    }
    await upsertRow("property", "id", { id: 1, ...values });
    refreshAll();
    return { ok: true, message: "Informações da chácara salvas." };
  } catch (e) {
    return fail(e);
  }
}

export async function setOfficialScenario(scenarioId: string | null): Promise<ActionResult> {
  try {
    await requireAdmin();
    if (scenarioId !== null && !isUuid(scenarioId)) throw new ValidationError("Cenário inválido.");
    await query("update trip_settings set official_scenario_id = $1 where id = 1", [scenarioId]);
    refreshAll();
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

/** Ajusta a quantidade de pagantes do cenário para o número de participantes cadastrados nele. */
export async function syncScenarioPayers(scenarioId: string, count: number): Promise<ActionResult> {
  try {
    await requireAdmin();
    if (!isUuid(scenarioId) || !Number.isInteger(count) || count < 1) throw new ValidationError("Dados inválidos.");
    await query("update scenarios set payers_count = $1 where id = $2", [count, scenarioId]);
    refreshAll();
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

// ---------------------------------------------------------------------
// Pagamentos
// ---------------------------------------------------------------------

/** Registra o pagamento da próxima parcela em aberto (valor calculado no servidor). */
export async function payNextInstallment(participantId: string, paidOn?: string): Promise<ActionResult> {
  try {
    await requireAdmin();
    if (!isUuid(participantId)) throw new ValidationError("Participante inválido.");
    const date = paidOn && isIsoDate(paidOn) ? paidOn : todayISO();
    const finance = await loadFinance();
    const plan = finance.plans.find((p) => p.participant.id === participantId);
    if (!plan) throw new ValidationError("Participante não encontrado.");
    const next = plan.installments.find((i) => i.status !== "paga");
    if (!next) throw new ValidationError("Não há parcelas em aberto para este participante.");
    await insertRow("payments", {
      participant_id: participantId,
      amount_cents: next.amountCents - next.paidCents,
      paid_on: date,
      installment_number: next.number,
    });
    refreshAll();
    return { ok: true, message: `Parcela ${next.number} registrada.` };
  } catch (e) {
    return fail(e);
  }
}

// ---------------------------------------------------------------------
// Fotos (Vercel Blob)
// ---------------------------------------------------------------------

const ALLOWED_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};
const MAX_BYTES = 4 * 1024 * 1024;

function isBlobConfigured() {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);
}

/**
 * Recebe uma foto (já reduzida no navegador), envia ao Vercel Blob e registra no banco.
 * Uma foto por chamada, para respeitar o limite de tamanho das funções.
 */
export async function uploadPhoto(form: FormData): Promise<ActionResult> {
  try {
    await requireAdmin();
    if (!isBlobConfigured()) {
      throw new ValidationError("O armazenamento de fotos (Vercel Blob) ainda não foi conectado ao projeto. Veja o README.");
    }
    const target = String(form.get("target") ?? "");
    if (target !== "property_photos" && target !== "gallery_photos") throw new ValidationError("Destino inválido.");
    const file = form.get("file");
    if (!(file instanceof File) || file.size === 0) throw new ValidationError("Escolha uma imagem.");
    const ext = ALLOWED_TYPES[file.type];
    if (!ext) throw new ValidationError("Formato não suportado. Use JPG, PNG, WEBP ou GIF.");
    if (file.size > MAX_BYTES) throw new ValidationError("A imagem passa de 4 MB. Envie uma versão menor.");

    const folder = target === "property_photos" ? "chacara" : "galeria";
    const pathname = `${folder}/${todayISO()}-${randomUUID()}.${ext}`;
    let blob;
    try {
      blob = await put(pathname, file, { access: "public", contentType: file.type, addRandomSuffix: false });
    } catch (e) {
      console.error(e);
      throw new ValidationError(
        "O envio para o Vercel Blob falhou. Confira se o Blob store foi criado com acesso público (Public) e conectado ao projeto.",
      );
    }

    const caption = String(form.get("caption") ?? "").trim().slice(0, 500) || null;
    if (target === "property_photos") {
      await transaction(async (c) => {
        const { rows } = await c.query<{ n: number }>("select count(*)::int as n from property_photos");
        const n = rows[0]?.n ?? 0;
        await c.query(
          "insert into property_photos (storage_path, url, caption, sort_order, is_cover) values ($1, $2, $3, $4, $5)",
          [blob.pathname, blob.url, caption, n + 1, n === 0],
        );
      });
    } else {
      const albumId = String(form.get("albumId") ?? "");
      const takenOn = String(form.get("takenOn") ?? "");
      await insertRow("gallery_photos", {
        storage_path: blob.pathname,
        url: blob.url,
        caption,
        album_id: isUuid(albumId) ? albumId : null,
        taken_on: isIsoDate(takenOn) ? takenOn : null,
      });
    }
    refreshAll();
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

/** Adiciona uma foto da chácara por link (ex.: imagem copiada do anúncio). */
export async function addPropertyPhotoByUrl(_prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  try {
    await requireAdmin();
    const url = String(form.get("url") ?? "").trim();
    const caption = String(form.get("caption") ?? "").trim().slice(0, 500) || null;
    if (!/^https:\/\/\S+$/i.test(url) || url.length > 2000) throw new ValidationError("Informe um link https válido para a imagem.");
    await transaction(async (c) => {
      const { rows } = await c.query<{ n: number }>("select count(*)::int as n from property_photos");
      const n = rows[0]?.n ?? 0;
      await c.query(
        "insert into property_photos (storage_path, url, caption, sort_order, is_cover) values (null, $1, $2, $3, $4)",
        [url, caption, n + 1, n === 0],
      );
    });
    refreshAll();
    return { ok: true, message: "Foto adicionada." };
  } catch (e) {
    return fail(e);
  }
}

export async function setCoverPhoto(id: string): Promise<ActionResult> {
  try {
    await requireAdmin();
    if (!isUuid(id)) throw new ValidationError("Foto inválida.");
    await query("update property_photos set is_cover = (id = $1)", [id]);
    refreshAll();
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}
