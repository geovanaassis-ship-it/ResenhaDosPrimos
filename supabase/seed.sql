-- =====================================================================
-- Dados iniciais da Resenha dos Primos.
-- Rode UMA vez, logo depois de 0001_schema.sql.
-- Tudo aqui é editável depois pela área administrativa do site.
-- =====================================================================

-- Cenários de divisão (alternativos — apenas um é o oficial)
insert into public.scenarios (id, name, description, payers_count, installments, sort_order) values
  ('11111111-1111-4111-8111-111111111111', 'Por cabeça', 'Todos os participantes dividem igualmente.', 29, 10, 1),
  ('22222222-2222-4222-8222-222222222222', 'Por primos e agregados', 'Divisão entre primos e agregados.', 20, 10, 2),
  ('33333333-3333-4333-8333-333333333333', 'Por primos pagantes', 'Divisão apenas entre os primos pagantes.', 9, 10, 3);

-- Informações da viagem
insert into public.trip_settings (id, trip_name, start_date, end_date, location_label, expected_participants, first_due_date, official_scenario_id)
values (1, 'Resenha dos Primos', '2027-11-13', '2027-11-15', 'Chácara selecionada no Airbnb', 29, '2027-01-10', null);

-- Orçamento inicial
insert into public.budget_items (description, kind, amount_cents, sort_order) values
  ('Aluguel da chácara', 'chacara', 408500, 1),
  ('Alimentação', 'alimentacao', 500000, 2);

-- Chácara: apenas o link do anúncio. Os demais dados devem ser
-- preenchidos pela administradora com as informações reais do anúncio.
insert into public.property (id, airbnb_url) values
  (1, 'https://www.airbnb.com.br/rooms/10923065?unique_share_id=9051399b-5355-4607-b29e-e93c0e99b84d&viralityEntryPoint=1&s=76&check_in=2027-11-13&check_out=2027-11-15&guests=16&adults=16');

-- Títulos dos dias da programação
insert into public.day_notes (day, title) values
  ('2027-11-13', 'Chegada e início da reunião familiar'),
  ('2027-11-14', 'Dia principal da confraternização'),
  ('2027-11-15', 'Último dia e encerramento');
