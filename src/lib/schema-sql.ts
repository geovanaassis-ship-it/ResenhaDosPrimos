/**
 * Estrutura do banco (PostgreSQL / Neon).
 * É aplicada automaticamente no primeiro acesso ao site (ver ensureSchema em db.ts),
 * então não é preciso rodar nada manualmente.
 *
 * Valores monetários ficam em CENTAVOS (bigint), nunca em ponto flutuante.
 * O banco só é acessado pelo servidor; o navegador nunca recebe credenciais.
 */

export const SCHEMA_SQL = /* sql */ `
create extension if not exists pgcrypto;

create or replace function set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

create table if not exists scenarios (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  payers_count integer not null check (payers_count > 0),
  installments integer not null default 10 check (installments between 1 and 60),
  total_override_cents bigint check (total_override_cents is null or total_override_cents >= 0),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists trip_settings (
  id smallint primary key default 1 check (id = 1),
  trip_name text not null default 'Resenha dos Primos',
  start_date date not null,
  end_date date not null,
  location_label text,
  expected_participants integer not null default 0,
  first_due_date date,
  official_scenario_id uuid references scenarios(id) on delete set null,
  welcome_message text,
  updated_at timestamptz not null default now()
);

create table if not exists budget_items (
  id uuid primary key default gen_random_uuid(),
  description text not null,
  kind text not null default 'outro' check (kind in ('chacara', 'alimentacao', 'outro')),
  amount_cents bigint not null check (amount_cents >= 0),
  notes text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists budget_history (
  id bigint generated always as identity primary key,
  changed_at timestamptz not null default now(),
  action text not null check (action in ('criado', 'alterado', 'excluido')),
  budget_item_id uuid,
  description text not null,
  old_amount_cents bigint,
  new_amount_cents bigint
);

-- Histórico automático: toda mudança nas despesas fica registrada.
create or replace function log_budget_change()
returns trigger language plpgsql as $$
begin
  if tg_op = 'INSERT' then
    insert into budget_history(action, budget_item_id, description, old_amount_cents, new_amount_cents)
    values ('criado', new.id, new.description, null, new.amount_cents);
    return new;
  elsif tg_op = 'UPDATE' then
    if new.amount_cents is distinct from old.amount_cents or new.description is distinct from old.description then
      insert into budget_history(action, budget_item_id, description, old_amount_cents, new_amount_cents)
      values ('alterado', new.id, new.description, old.amount_cents, new.amount_cents);
    end if;
    return new;
  else
    insert into budget_history(action, budget_item_id, description, old_amount_cents, new_amount_cents)
    values ('excluido', old.id, old.description, old.amount_cents, null);
    return old;
  end if;
end $$;

drop trigger if exists budget_items_log on budget_items;
create trigger budget_items_log after insert or update or delete on budget_items
for each row execute function log_budget_change();

create table if not exists participants (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  category text not null default 'primo' check (category in ('primo', 'agregado', 'outra')),
  scenario_id uuid references scenarios(id) on delete set null,
  is_payer boolean not null default true,
  custom_total_cents bigint check (custom_total_cents is null or custom_total_cents >= 0),
  notes text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists payments (
  id uuid primary key default gen_random_uuid(),
  participant_id uuid not null references participants(id) on delete cascade,
  amount_cents bigint not null check (amount_cents > 0),
  paid_on date not null,
  installment_number integer,
  notes text,
  created_at timestamptz not null default now()
);
create index if not exists payments_participant_idx on payments(participant_id);

create table if not exists property (
  id smallint primary key default 1 check (id = 1),
  name text, address text, description text, bedrooms text, beds text, bathrooms text, guests text,
  pool text, barbecue text, kitchen text, parking text, wifi text, amenities text, rules text,
  check_in text, check_out text, important_info text, family_notes text, airbnb_url text,
  updated_at timestamptz not null default now()
);

create table if not exists property_photos (
  id uuid primary key default gen_random_uuid(),
  storage_path text,
  url text not null,
  caption text,
  is_cover boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists meals (
  id uuid primary key default gen_random_uuid(),
  day date not null,
  meal_type text not null check (meal_type in ('cafe', 'almoco', 'jantar', 'petiscos', 'bebidas', 'sobremesas')),
  dish text not null,
  ingredients text,
  notes text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists shopping_items (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text,
  quantity numeric(10, 2),
  unit text,
  estimated_cents bigint check (estimated_cents is null or estimated_cents >= 0),
  paid_cents bigint check (paid_cents is null or paid_cents >= 0),
  status text not null default 'pendente' check (status in ('pendente', 'comprado')),
  buyer text,
  created_at timestamptz not null default now()
);

create table if not exists schedule_items (
  id uuid primary key default gen_random_uuid(),
  day date not null,
  time text,
  activity text not null,
  description text,
  responsible text,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists day_notes (
  day date primary key,
  title text not null
);

create table if not exists tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text,
  responsible text,
  day date,
  status text not null default 'pendente' check (status in ('pendente', 'andamento', 'concluida')),
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists games (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  materials text,
  responsible text,
  planned_time text,
  created_at timestamptz not null default now()
);

create table if not exists albums (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  album_date date,
  created_at timestamptz not null default now()
);

create table if not exists gallery_photos (
  id uuid primary key default gen_random_uuid(),
  album_id uuid references albums(id) on delete set null,
  storage_path text,
  url text not null,
  caption text,
  taken_on date,
  created_at timestamptz not null default now()
);

drop trigger if exists scenarios_updated on scenarios;
create trigger scenarios_updated before update on scenarios for each row execute function set_updated_at();
drop trigger if exists trip_settings_updated on trip_settings;
create trigger trip_settings_updated before update on trip_settings for each row execute function set_updated_at();
drop trigger if exists budget_items_updated on budget_items;
create trigger budget_items_updated before update on budget_items for each row execute function set_updated_at();
drop trigger if exists participants_updated on participants;
create trigger participants_updated before update on participants for each row execute function set_updated_at();
drop trigger if exists property_updated on property;
create trigger property_updated before update on property for each row execute function set_updated_at();
`;

/** Dados iniciais — gravados só quando o banco está vazio. Tudo é editável depois. */
export const SEED_SQL = /* sql */ `
insert into scenarios (id, name, description, payers_count, installments, sort_order) values
  ('11111111-1111-4111-8111-111111111111', 'Por cabeça', 'Todos os participantes dividem igualmente.', 29, 10, 1),
  ('22222222-2222-4222-8222-222222222222', 'Por primos e agregados', 'Divisão entre primos e agregados.', 20, 10, 2),
  ('33333333-3333-4333-8333-333333333333', 'Por primos pagantes', 'Divisão apenas entre os primos pagantes.', 9, 10, 3)
on conflict (id) do nothing;

insert into trip_settings (id, trip_name, start_date, end_date, location_label, expected_participants, first_due_date)
values (1, 'Resenha dos Primos', '2027-11-13', '2027-11-15', 'Chácara selecionada no Airbnb', 29, '2027-01-10')
on conflict (id) do nothing;

insert into budget_items (description, kind, amount_cents, sort_order) values
  ('Aluguel da chácara', 'chacara', 408500, 1),
  ('Alimentação', 'alimentacao', 500000, 2);

-- Chácara: apenas o link do anúncio; o restante é preenchido pela administradora.
insert into property (id, airbnb_url) values
  (1, 'https://www.airbnb.com.br/rooms/10923065?unique_share_id=9051399b-5355-4607-b29e-e93c0e99b84d&viralityEntryPoint=1&s=76&check_in=2027-11-13&check_out=2027-11-15&guests=16&adults=16')
on conflict (id) do nothing;

insert into day_notes (day, title) values
  ('2027-11-13', 'Chegada e início da reunião familiar'),
  ('2027-11-14', 'Dia principal da confraternização'),
  ('2027-11-15', 'Último dia e encerramento')
on conflict (day) do nothing;
`;
