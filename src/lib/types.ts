export type Scenario = {
  id: string;
  name: string;
  description: string | null;
  payers_count: number;
  installments: number;
  total_override_cents: number | null;
  sort_order: number;
};

export type TripSettings = {
  id: number;
  trip_name: string;
  start_date: string;
  end_date: string;
  location_label: string | null;
  expected_participants: number;
  first_due_date: string | null;
  official_scenario_id: string | null;
  welcome_message: string | null;
  updated_at: string;
};

export type BudgetKind = "chacara" | "alimentacao" | "outro";

export type BudgetItem = {
  id: string;
  description: string;
  kind: BudgetKind;
  amount_cents: number;
  notes: string | null;
  sort_order: number;
};

export type BudgetHistory = {
  id: number;
  changed_at: string;
  action: "criado" | "alterado" | "excluido";
  budget_item_id: string | null;
  description: string;
  old_amount_cents: number | null;
  new_amount_cents: number | null;
};

export type ParticipantCategory = "primo" | "agregado" | "outra";

export type Participant = {
  id: string;
  full_name: string;
  category: ParticipantCategory;
  scenario_id: string | null;
  is_payer: boolean;
  custom_total_cents: number | null;
  notes: string | null;
  sort_order: number;
  created_at: string;
};

export type Payment = {
  id: string;
  participant_id: string;
  amount_cents: number;
  paid_on: string;
  installment_number: number | null;
  notes: string | null;
  created_at: string;
};

export type Property = {
  id: number;
  name: string | null;
  address: string | null;
  description: string | null;
  bedrooms: string | null;
  beds: string | null;
  bathrooms: string | null;
  guests: string | null;
  pool: string | null;
  barbecue: string | null;
  kitchen: string | null;
  parking: string | null;
  wifi: string | null;
  amenities: string | null;
  rules: string | null;
  check_in: string | null;
  check_out: string | null;
  important_info: string | null;
  family_notes: string | null;
  airbnb_url: string | null;
};

export type Photo = {
  id: string;
  storage_path: string | null;
  url: string;
  caption: string | null;
};

export type PropertyPhoto = Photo & { is_cover: boolean; sort_order: number };

export type MealType = "cafe" | "almoco" | "jantar" | "petiscos" | "bebidas" | "sobremesas";

export type Meal = {
  id: string;
  day: string;
  meal_type: MealType;
  dish: string;
  ingredients: string | null;
  notes: string | null;
  sort_order: number;
};

export type ShoppingItem = {
  id: string;
  name: string;
  category: string | null;
  quantity: number | null;
  unit: string | null;
  estimated_cents: number | null;
  paid_cents: number | null;
  status: "pendente" | "comprado";
  buyer: string | null;
};

export type ScheduleItem = {
  id: string;
  day: string;
  time: string | null;
  activity: string;
  description: string | null;
  responsible: string | null;
  notes: string | null;
};

export type DayNote = { day: string; title: string };

export type Task = {
  id: string;
  title: string;
  category: string | null;
  responsible: string | null;
  day: string | null;
  status: "pendente" | "andamento" | "concluida";
  notes: string | null;
};

export type Game = {
  id: string;
  name: string;
  description: string | null;
  materials: string | null;
  responsible: string | null;
  planned_time: string | null;
};

export type Album = {
  id: string;
  name: string;
  description: string | null;
  album_date: string | null;
};

export type GalleryPhoto = Photo & { album_id: string | null; taken_on: string | null; created_at: string };
