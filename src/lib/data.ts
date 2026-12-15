import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { publicClient } from "./supabase/server";
import { budgetTotal, computeFinance } from "./finance";
import { todayISO } from "./dates";
import type {
  Album, BudgetHistory, BudgetItem, DayNote, GalleryPhoto, Game, Meal, Participant, Payment, Property,
  PropertyPhoto, Scenario, ScheduleItem, ShoppingItem, Task, TripSettings,
} from "./types";

/** Leituras públicas — usam a chave anon, limitada pelo RLS a SELECT. */

async function rows<T>(query: PromiseLike<{ data: unknown; error: { message: string } | null }>): Promise<T[]> {
  const { data, error } = await query;
  if (error) throw new Error(`Erro ao carregar dados: ${error.message}`);
  return (data ?? []) as T[];
}

/** Converte colunas bigint (que podem chegar como string) em number. */
function num<T extends Record<string, unknown>>(list: T[], keys: (keyof T)[]): T[] {
  return list.map((r) => {
    const c = { ...r };
    for (const k of keys) if (c[k] != null) (c as Record<string, unknown>)[k as string] = Number(c[k]);
    return c;
  });
}

export async function getSettings(db: SupabaseClient = publicClient()): Promise<TripSettings> {
  const { data, error } = await db.from("trip_settings").select("*").eq("id", 1).maybeSingle();
  if (error) throw new Error(`Erro ao carregar dados: ${error.message}`);
  if (!data) throw new Error("Configurações da viagem não encontradas. Rode o arquivo supabase/seed.sql.");
  return data as TripSettings;
}

export async function getScenarios(db: SupabaseClient = publicClient()) {
  const list = await rows<Scenario>(db.from("scenarios").select("*").order("sort_order").order("created_at"));
  return num(list, ["total_override_cents"]);
}

export async function getBudgetItems(db: SupabaseClient = publicClient()) {
  const list = await rows<BudgetItem>(db.from("budget_items").select("*").order("sort_order").order("created_at"));
  return num(list, ["amount_cents"]);
}

export async function getBudgetHistory(db: SupabaseClient = publicClient(), limit = 50) {
  const list = await rows<BudgetHistory>(db.from("budget_history").select("*").order("changed_at", { ascending: false }).limit(limit));
  return num(list, ["old_amount_cents", "new_amount_cents"]);
}

export async function getParticipants(db: SupabaseClient = publicClient()) {
  const list = await rows<Participant>(db.from("participants").select("*").order("sort_order").order("created_at"));
  return num(list, ["custom_total_cents"]);
}

export async function getPayments(db: SupabaseClient = publicClient()) {
  const list = await rows<Payment>(db.from("payments").select("*").order("paid_on").order("created_at"));
  return num(list, ["amount_cents"]);
}

export async function loadFinance(db: SupabaseClient = publicClient()) {
  const [settings, scenarios, budget, participants, payments] = await Promise.all([
    getSettings(db), getScenarios(db), getBudgetItems(db), getParticipants(db), getPayments(db),
  ]);
  const total = budgetTotal(budget);
  const finance = computeFinance({
    participants, payments, scenarios, settings, budgetTotalCents: total, today: todayISO(),
  });
  return { settings, scenarios, budget, budgetTotalCents: total, participants, payments, ...finance };
}

export async function getProperty(db: SupabaseClient = publicClient()): Promise<Property | null> {
  const { data, error } = await db.from("property").select("*").eq("id", 1).maybeSingle();
  if (error) throw new Error(`Erro ao carregar dados: ${error.message}`);
  return data as Property | null;
}

export async function getPropertyPhotos(db: SupabaseClient = publicClient()) {
  return rows<PropertyPhoto>(
    db.from("property_photos").select("*").order("is_cover", { ascending: false }).order("sort_order").order("created_at"),
  );
}

export async function getMeals(db: SupabaseClient = publicClient()) {
  return rows<Meal>(db.from("meals").select("*").order("day").order("sort_order").order("created_at"));
}

export async function getShoppingItems(db: SupabaseClient = publicClient()) {
  const list = await rows<ShoppingItem>(db.from("shopping_items").select("*").order("status").order("category").order("name"));
  return num(list, ["estimated_cents", "paid_cents", "quantity"]);
}

export async function getSchedule(db: SupabaseClient = publicClient()) {
  return rows<ScheduleItem>(db.from("schedule_items").select("*").order("day").order("time", { nullsFirst: false }).order("created_at"));
}

export async function getDayNotes(db: SupabaseClient = publicClient()) {
  return rows<DayNote>(db.from("day_notes").select("*").order("day"));
}

export async function getTasks(db: SupabaseClient = publicClient()) {
  return rows<Task>(db.from("tasks").select("*").order("category", { nullsFirst: false }).order("day", { nullsFirst: false }).order("created_at"));
}

export async function getGames(db: SupabaseClient = publicClient()) {
  return rows<Game>(db.from("games").select("*").order("created_at"));
}

export async function getAlbums(db: SupabaseClient = publicClient()) {
  return rows<Album>(db.from("albums").select("*").order("album_date", { nullsFirst: false }).order("created_at"));
}

export async function getGalleryPhotos(db: SupabaseClient = publicClient()) {
  return rows<GalleryPhoto>(
    db.from("gallery_photos").select("*").order("taken_on", { ascending: false, nullsFirst: false }).order("created_at", { ascending: false }),
  );
}
