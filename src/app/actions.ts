"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { randomUUID } from "node:crypto";
import { checkPassword, createSession, destroySession, requireAdmin, UnauthorizedError } from "@/lib/auth";
import { adminClient } from "@/lib/supabase/server";
import { ENTITIES, PROPERTY_FIELDS, SETTINGS_FIELDS, type EntityName } from "@/lib/entities";
import { isIsoDate, isUuid, parseFields, ValidationError } from "@/lib/parse-form";
import { loadFinance } from "@/lib/data";
import { todayISO } from "@/lib/dates";

export type ActionResult = { ok: boolean; error?: string; message?: string };

function fail(e: unknown): ActionResult {
  if (e instanceof ValidationError || e instanceof UnauthorizedError) return { ok: false, error: e.message };
  console.error(e);
  const msg = e instanceof Error ? e.message : String(e);
  return { ok: false, error: `Não foi possível salvar. ${msg}` };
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
    return { ok: false, error: "A senha administrativa ainda não foi configurada no servidor (ADMIN_PASSWORD_HASH / ADMIN_SESSION_SECRET)." };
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
// CRUD genérico
// ---------------------------------------------------------------------

export async function saveRecord(entity: string, id: string | null, form: FormData): Promise<ActionResult> {
  try {
    await requireAdmin();
    assertEntity(entity);
    const config = ENTITIES[entity];
    const values = parseFields(config.fields, form);
    if (entity === "participants" && values.sort_order == null) delete values.sort_order;
    if (values.sort_order === null) values.sort_order = 0;
    const db = adminClient();

    if (config.key) {
      const { error } = await db.from(entity).upsert(values, { onConflict: config.key });
      if (error) throw new Error(error.message);
    } else if (id) {
      if (!isUuid(id)) throw new ValidationError("Registro inválido.");
      const { error } = await db.from(entity).update(values).eq("id", id);
      if (error) throw new Error(error.message);
    } else {
      if (entity === "participants" && values.sort_order == null) {
        const { count } = await db.from("participants").select("id", { count: "exact", head: true });
        values.sort_order = (count ?? 0) + 1;
      }
      const { error } = await db.from(entity).insert(values);
      if (error) throw new Error(error.message);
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
    const db = adminClient();
    const key = ENTITIES[entity].key ?? "id";
    if (key === "id" && !isUuid(id)) throw new ValidationError("Registro inválido.");

    // Fotos: apaga também o arquivo no Storage.
    if (entity === "gallery_photos" || entity === "property_photos") {
      const { data } = await db.from(entity).select("storage_path").eq("id", id).maybeSingle();
      if (data?.storage_path) await db.storage.from("fotos").remove([data.storage_path]);
    }
    const { error } = await db.from(entity).delete().eq(key, id);
    if (error) throw new Error(error.message);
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
    const { error } = await adminClient().from("trip_settings").update(values).eq("id", 1);
    if (error) throw new Error(error.message);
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
    const { error } = await adminClient().from("property").upsert({ id: 1, ...values });
    if (error) throw new Error(error.message);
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
    const { error } = await adminClient().from("trip_settings").update({ official_scenario_id: scenarioId }).eq("id", 1);
    if (error) throw new Error(error.message);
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
    const { error } = await adminClient().from("scenarios").update({ payers_count: count }).eq("id", scenarioId);
    if (error) throw new Error(error.message);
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
    const finance = await loadFinance(adminClient());
    const plan = finance.plans.find((p) => p.participant.id === participantId);
    if (!plan) throw new ValidationError("Participante não encontrado.");
    const next = plan.installments.find((i) => i.status !== "paga");
    if (!next) throw new ValidationError("Não há parcelas em aberto para este participante.");
    const amount = next.amountCents - next.paidCents;
    const { error } = await adminClient().from("payments").insert({
      participant_id: participantId,
      amount_cents: amount,
      paid_on: date,
      installment_number: next.number,
      notes: null,
    });
    if (error) throw new Error(error.message);
    refreshAll();
    return { ok: true, message: `Parcela ${next.number} registrada.` };
  } catch (e) {
    return fail(e);
  }
}

// ---------------------------------------------------------------------
// Fotos (Supabase Storage)
// ---------------------------------------------------------------------

const ALLOWED_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

export type UploadTarget = ActionResult & { path?: string; token?: string; publicUrl?: string };

/**
 * Gera uma URL assinada de upload (válida por poucos minutos) para a
 * administradora enviar a imagem direto ao Supabase Storage.
 */
export async function createUploadTarget(folder: "chacara" | "galeria", contentType: string): Promise<UploadTarget> {
  try {
    await requireAdmin();
    if (folder !== "chacara" && folder !== "galeria") throw new ValidationError("Pasta inválida.");
    const ext = ALLOWED_TYPES[contentType];
    if (!ext) throw new ValidationError("Formato de imagem não suportado. Use JPG, PNG, WEBP ou GIF.");
    const path = `${folder}/${new Date().toISOString().slice(0, 10)}-${randomUUID()}.${ext}`;
    const db = adminClient();
    const { data, error } = await db.storage.from("fotos").createSignedUploadUrl(path);
    if (error || !data) throw new Error(error?.message ?? "Falha ao preparar o envio.");
    const publicUrl = db.storage.from("fotos").getPublicUrl(path).data.publicUrl;
    return { ok: true, path, token: data.token, publicUrl };
  } catch (e) {
    return fail(e);
  }
}

export async function registerPhoto(
  target: "property_photos" | "gallery_photos",
  photo: { path: string; caption?: string; albumId?: string | null; takenOn?: string | null },
): Promise<ActionResult> {
  try {
    await requireAdmin();
    if (target !== "property_photos" && target !== "gallery_photos") throw new ValidationError("Destino inválido.");
    const folder = target === "property_photos" ? "chacara/" : "galeria/";
    if (!photo.path.startsWith(folder) || photo.path.includes("..")) throw new ValidationError("Arquivo inválido.");
    const db = adminClient();
    const url = db.storage.from("fotos").getPublicUrl(photo.path).data.publicUrl;
    const caption = photo.caption?.trim().slice(0, 500) || null;

    if (target === "property_photos") {
      const { count } = await db.from("property_photos").select("id", { count: "exact", head: true });
      const { error } = await db.from("property_photos").insert({
        storage_path: photo.path, url, caption, sort_order: (count ?? 0) + 1, is_cover: (count ?? 0) === 0,
      });
      if (error) throw new Error(error.message);
    } else {
      const albumId = photo.albumId && isUuid(photo.albumId) ? photo.albumId : null;
      const takenOn = photo.takenOn && isIsoDate(photo.takenOn) ? photo.takenOn : null;
      const { error } = await db.from("gallery_photos").insert({
        storage_path: photo.path, url, caption, album_id: albumId, taken_on: takenOn,
      });
      if (error) throw new Error(error.message);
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
    if (!/^https:\/\/\S+$/i.test(url)) throw new ValidationError("Informe um link https válido para a imagem.");
    const db = adminClient();
    const { count } = await db.from("property_photos").select("id", { count: "exact", head: true });
    const { error } = await db.from("property_photos").insert({
      url, caption, storage_path: null, sort_order: (count ?? 0) + 1, is_cover: (count ?? 0) === 0,
    });
    if (error) throw new Error(error.message);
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
    const db = adminClient();
    const r1 = await db.from("property_photos").update({ is_cover: false }).neq("id", id);
    if (r1.error) throw new Error(r1.error.message);
    const r2 = await db.from("property_photos").update({ is_cover: true }).eq("id", id);
    if (r2.error) throw new Error(r2.error.message);
    refreshAll();
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}
