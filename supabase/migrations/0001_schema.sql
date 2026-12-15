-- =====================================================================
-- Resenha dos Primos — estrutura do banco de dados (Supabase / Postgres)
--
-- Segurança:
--   * RLS habilitado em TODAS as tabelas.
--   * Os papéis públicos (anon / authenticated) só podem LER (SELECT).
--   * Nenhuma política de escrita é criada: inserções, alterações e
--     exclusões só são possíveis com a chave service_role, que fica
--     apenas no servidor (Vercel) e é usada depois que a senha
--     administrativa é validada no backend.
--   * Valores monetários são guardados em CENTAVOS (bigint), nunca em float.
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- Funções auxiliares
-- ---------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- ---------------------------------------------------------------------
-- Cenários de divisão
-- ---------------------------------------------------------------------
create table public.scenarios (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  payers_count integer not null check (payers_count > 0),
  installments integer not null default 10 check (installments between 1 and 60),
  -- Quando nulo, usa o total do orçamento (soma das despesas).
  total_override_cents bigint check (total_override_cents is null or total_override_cents >= 0),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Informações gerais da viagem (linha única, id = 1)
-- ---------------------------------------------------------------------
create table public.trip_settings (
  id smallint primary key default 1 check (id = 1),
  trip_name text not null default 'Resenha dos Primos',
  start_date date not null,
  end_date date not null,
  location_label text,
  expected_participants integer not null default 0,
  first_due_date date,               -- vencimento da 1ª parcela
  official_scenario_id uuid references public.scenarios(id) on delete set null,
  welcome_message text,
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Orçamento / despesas
-- ---------------------------------------------------------------------
create table public.budget_items (
  id uuid primary key default gen_random_uuid(),
  description text not null,
  kind text not null default 'outro' check (kind in ('chacara', 'alimentacao', 'outro')),
  amount_cents bigint not null check (amount_cents >= 0),
  notes text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.budget_history (
  id bigint generated always as identity primary key,
  changed_at timestamptz not null default now(),
  action text not null check (action in ('criado', 'alterado', 'excluido')),
  budget_item_id uuid,
  description text not null,
  old_amount_cents bigint,
  new_amount_cents bigint
);

-- Histórico automático: qualquer mudança nas despesas fica registrada.
create or replace function public.log_budget_change()
returns trigger language plpgsql security definer set search_path = public as $$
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

create trigger budget_items_log
after insert or update or delete on public.budget_items
for each row execute function public.log_budget_change();

-- ---------------------------------------------------------------------
-- Participantes e pagamentos
-- ---------------------------------------------------------------------
create table public.participants (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  category text not null default 'primo' check (category in ('primo', 'agregado', 'outra')),
  -- Nulo = segue o cenário oficial.
  scenario_id uuid references public.scenarios(id) on delete set null,
  -- Se falso, a pessoa não entra na divisão (ex.: regras futuras para crianças).
  is_payer boolean not null default true,
  -- Valor individual definido manualmente (substitui o cálculo do cenário).
  custom_total_cents bigint check (custom_total_cents is null or custom_total_cents >= 0),
  notes text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  participant_id uuid not null references public.participants(id) on delete cascade,
  amount_cents bigint not null check (amount_cents > 0),
  paid_on date not null,
  installment_number integer,  -- referência informativa à parcela
  notes text,
  created_at timestamptz not null default now()
);
create index payments_participant_idx on public.payments(participant_id);

-- ---------------------------------------------------------------------
-- A Chácara
-- ---------------------------------------------------------------------
create table public.property (
  id smallint primary key default 1 check (id = 1),
  name text,
  address text,
  description text,
  bedrooms text,
  beds text,
  bathrooms text,
  guests text,
  pool text,
  barbecue text,
  kitchen text,
  parking text,
  wifi text,
  amenities text,
  rules text,
  check_in text,
  check_out text,
  important_info text,
  family_notes text,
  airbnb_url text,
  updated_at timestamptz not null default now()
);

create table public.property_photos (
  id uuid primary key default gen_random_uuid(),
  storage_path text,
  url text not null,
  caption text,
  is_cover boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Alimentação
-- ---------------------------------------------------------------------
create table public.meals (
  id uuid primary key default gen_random_uuid(),
  day date not null,
  meal_type text not null check (meal_type in ('cafe', 'almoco', 'jantar', 'petiscos', 'bebidas', 'sobremesas')),
  dish text not null,
  ingredients text,
  notes text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table public.shopping_items (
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

-- ---------------------------------------------------------------------
-- Programação, tarefas e brincadeiras
-- ---------------------------------------------------------------------
create table public.schedule_items (
  id uuid primary key default gen_random_uuid(),
  day date not null,
  time text,
  activity text not null,
  description text,
  responsible text,
  notes text,
  created_at timestamptz not null default now()
);

create table public.day_notes (
  day date primary key,
  title text not null
);

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text,
  responsible text,
  day date,
  status text not null default 'pendente' check (status in ('pendente', 'andamento', 'concluida')),
  notes text,
  created_at timestamptz not null default now()
);

create table public.games (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  materials text,
  responsible text,
  planned_time text,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Galeria da família
-- ---------------------------------------------------------------------
create table public.albums (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  album_date date,
  created_at timestamptz not null default now()
);

create table public.gallery_photos (
  id uuid primary key default gen_random_uuid(),
  album_id uuid references public.albums(id) on delete set null,
  storage_path text,
  url text not null,
  caption text,
  taken_on date,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- updated_at automático
-- ---------------------------------------------------------------------
create trigger scenarios_updated before update on public.scenarios for each row execute function public.set_updated_at();
create trigger trip_settings_updated before update on public.trip_settings for each row execute function public.set_updated_at();
create trigger budget_items_updated before update on public.budget_items for each row execute function public.set_updated_at();
create trigger participants_updated before update on public.participants for each row execute function public.set_updated_at();
create trigger property_updated before update on public.property for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- Permissões explícitas (projetos novos do Supabase podem não concedê-las
-- automaticamente) + RLS: leitura pública, escrita só via service_role.
-- ---------------------------------------------------------------------
grant usage on schema public to anon, authenticated, service_role;
grant select on all tables in schema public to anon, authenticated;
grant all on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;
do $$
declare t text;
begin
  foreach t in array array[
    'scenarios', 'trip_settings', 'budget_items', 'budget_history', 'participants',
    'payments', 'property', 'property_photos', 'meals', 'shopping_items',
    'schedule_items', 'day_notes', 'tasks', 'games', 'albums', 'gallery_photos'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('alter table public.%I force row level security', t);
    execute format('create policy "leitura publica" on public.%I for select to anon, authenticated using (true)', t);
    execute format('revoke insert, update, delete, truncate on public.%I from anon, authenticated', t);
  end loop;
end $$;

-- ---------------------------------------------------------------------
-- Armazenamento de imagens (Supabase Storage)
-- Bucket público para leitura; uploads só com URL assinada gerada pelo
-- servidor (após autenticação da administradora). Sem políticas de
-- escrita para anon/authenticated.
-- ---------------------------------------------------------------------
do $$
begin
  if exists (select 1 from information_schema.tables where table_schema = 'storage' and table_name = 'buckets') then
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values ('fotos', 'fotos', true, 15728640, array['image/jpeg', 'image/png', 'image/webp', 'image/gif'])
    on conflict (id) do nothing;
  end if;
end $$;
