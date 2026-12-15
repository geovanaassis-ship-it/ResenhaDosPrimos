import "server-only";
import { query, queryOne } from "./db";
import { budgetTotal, computeFinance } from "./finance";
import { todayISO } from "./dates";
import type {
  Album, BudgetHistory, BudgetItem, DayNote, GalleryPhoto, Game, Meal, Participant, Payment, Property,
  PropertyPhoto, Scenario, ScheduleItem, ShoppingItem, Task, TripSettings,
} from "./types";

/** Leituras do banco — executadas apenas no servidor. */

export async function getSettings(): Promise<TripSettings> {
  const row = await queryOne<TripSettings>("select * from trip_settings where id = 1");
  if (!row) throw new Error("Configurações da viagem não encontradas.");
  return row;
}

export const getScenarios = () => query<Scenario>("select * from scenarios order by sort_order, created_at");

export const getBudgetItems = () => query<BudgetItem>("select * from budget_items order by sort_order, created_at");

export const getBudgetHistory = (limit = 50) =>
  query<BudgetHistory>("select * from budget_history order by changed_at desc, id desc limit $1", [limit]);

export const getParticipants = () => query<Participant>("select * from participants order by sort_order, created_at");

export const getPayments = () => query<Payment>("select * from payments order by paid_on, created_at");

export async function loadFinance() {
  const [settings, scenarios, budget, participants, payments] = await Promise.all([
    getSettings(), getScenarios(), getBudgetItems(), getParticipants(), getPayments(),
  ]);
  const total = budgetTotal(budget);
  const finance = computeFinance({
    participants, payments, scenarios, settings, budgetTotalCents: total, today: todayISO(),
  });
  return { settings, scenarios, budget, budgetTotalCents: total, participants, payments, ...finance };
}

export const getProperty = () => queryOne<Property>("select * from property where id = 1");

export const getPropertyPhotos = () =>
  query<PropertyPhoto>("select * from property_photos order by is_cover desc, sort_order, created_at");

export const getMeals = () => query<Meal>("select * from meals order by day, sort_order, created_at");

export const getShoppingItems = () =>
  query<ShoppingItem>("select * from shopping_items order by status, category nulls last, name");

export const getSchedule = () =>
  query<ScheduleItem>("select * from schedule_items order by day, time nulls last, created_at");

export const getDayNotes = () => query<DayNote>("select * from day_notes order by day");

export const getTasks = () =>
  query<Task>("select * from tasks order by category nulls last, day nulls last, created_at");

export const getGames = () => query<Game>("select * from games order by created_at");

export const getAlbums = () => query<Album>("select * from albums order by album_date nulls last, created_at");

export const getGalleryPhotos = () =>
  query<GalleryPhoto>("select * from gallery_photos order by taken_on desc nulls last, created_at desc");
