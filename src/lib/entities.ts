/**
 * Descrição dos campos de cada tabela editável.
 * Usada tanto para montar os formulários (cliente) quanto para validar e
 * converter os dados no servidor — a validação real acontece no servidor.
 */

export type FieldType = "text" | "textarea" | "int" | "decimal" | "money" | "date" | "select" | "checkbox" | "hidden";

export type Option = { value: string; label: string };

export type Field = {
  name: string;
  label: string;
  type: FieldType;
  required?: boolean;
  options?: Option[];
  /** Opções carregadas na página (ex.: lista de cenários). O servidor aceita qualquer UUID/data válidos. */
  dynamicOptions?: "uuid" | "date";
  placeholder?: string;
  help?: string;
  min?: number;
  max?: number;
  /** Sugestões (datalist) para campos de texto. */
  suggestions?: string[];
};

export type EntityName =
  | "budget_items"
  | "scenarios"
  | "participants"
  | "payments"
  | "meals"
  | "shopping_items"
  | "schedule_items"
  | "day_notes"
  | "tasks"
  | "games"
  | "albums"
  | "gallery_photos"
  | "property_photos";

export type EntityConfig = {
  label: string;
  fields: Field[];
  /** Chave primária diferente de "id" (upsert). */
  key?: string;
};

export const MEAL_TYPES: Option[] = [
  { value: "cafe", label: "Café da manhã" },
  { value: "almoco", label: "Almoço" },
  { value: "jantar", label: "Jantar" },
  { value: "petiscos", label: "Petiscos" },
  { value: "bebidas", label: "Bebidas" },
  { value: "sobremesas", label: "Sobremesas" },
];

export const TASK_STATUS: Option[] = [
  { value: "pendente", label: "Pendente" },
  { value: "andamento", label: "Em andamento" },
  { value: "concluida", label: "Concluída" },
];

export const TASK_CATEGORIES = [
  "Compras",
  "Alimentação",
  "Organização da cozinha",
  "Limpeza",
  "Churrasco",
  "Organização dos quartos",
  "Organização geral",
];

export const PARTICIPANT_CATEGORIES: Option[] = [
  { value: "primo", label: "Primo(a)" },
  { value: "agregado", label: "Agregado(a)" },
  { value: "outra", label: "Outra" },
];

export const BUDGET_KINDS: Option[] = [
  { value: "chacara", label: "Chácara" },
  { value: "alimentacao", label: "Alimentação" },
  { value: "outro", label: "Outra despesa" },
];

export const SHOPPING_CATEGORIES = ["Carnes", "Bebidas", "Hortifruti", "Mercearia", "Padaria", "Laticínios", "Limpeza", "Descartáveis", "Outros"];

export const ENTITIES: Record<EntityName, EntityConfig> = {
  budget_items: {
    label: "despesa",
    fields: [
      { name: "description", label: "Descrição", type: "text", required: true },
      { name: "kind", label: "Tipo", type: "select", required: true, options: BUDGET_KINDS },
      { name: "amount_cents", label: "Valor (R$)", type: "money", required: true, placeholder: "0,00" },
      { name: "notes", label: "Observações", type: "textarea" },
      { name: "sort_order", label: "Ordem de exibição", type: "int" },
    ],
  },
  scenarios: {
    label: "cenário",
    fields: [
      { name: "name", label: "Nome do cenário", type: "text", required: true },
      { name: "description", label: "Descrição", type: "textarea" },
      { name: "payers_count", label: "Quantidade de pagantes", type: "int", required: true, min: 1, max: 500 },
      { name: "installments", label: "Quantidade de parcelas", type: "int", required: true, min: 1, max: 60 },
      {
        name: "total_override_cents",
        label: "Valor total próprio (R$)",
        type: "money",
        help: "Deixe em branco para usar o total do orçamento (recalculado automaticamente).",
      },
      { name: "sort_order", label: "Ordem de exibição", type: "int" },
    ],
  },
  participants: {
    label: "participante",
    fields: [
      { name: "full_name", label: "Nome completo", type: "text", required: true },
      { name: "category", label: "Categoria", type: "select", required: true, options: PARTICIPANT_CATEGORIES },
      {
        name: "scenario_id",
        label: "Cenário de pagamento",
        type: "select",
        dynamicOptions: "uuid",
        help: "Em branco = segue o cenário oficial.",
      },
      { name: "is_payer", label: "Participa da divisão (pagante)", type: "checkbox" },
      {
        name: "custom_total_cents",
        label: "Valor individual definido manualmente (R$)",
        type: "money",
        help: "Opcional. Em branco = valor calculado pelo cenário.",
      },
      { name: "notes", label: "Observações", type: "textarea" },
      { name: "sort_order", label: "Ordem", type: "int", help: "Define a ordem na lista e na distribuição dos centavos." },
    ],
  },
  payments: {
    label: "pagamento",
    fields: [
      { name: "participant_id", label: "Participante", type: "select", required: true, dynamicOptions: "uuid" },
      { name: "amount_cents", label: "Valor pago (R$)", type: "money", required: true },
      { name: "paid_on", label: "Data do pagamento", type: "date", required: true },
      { name: "installment_number", label: "Parcela nº (opcional)", type: "int", min: 1, max: 60 },
      { name: "notes", label: "Observações", type: "textarea" },
    ],
  },
  meals: {
    label: "prato",
    fields: [
      { name: "day", label: "Dia", type: "select", required: true, dynamicOptions: "date" },
      { name: "meal_type", label: "Refeição", type: "select", required: true, options: MEAL_TYPES },
      { name: "dish", label: "Prato / item", type: "text", required: true },
      { name: "ingredients", label: "Ingredientes", type: "textarea" },
      { name: "notes", label: "Observações", type: "textarea" },
      { name: "sort_order", label: "Ordem", type: "int" },
    ],
  },
  shopping_items: {
    label: "item de compra",
    fields: [
      { name: "name", label: "Produto", type: "text", required: true },
      { name: "category", label: "Categoria", type: "text", suggestions: SHOPPING_CATEGORIES },
      { name: "quantity", label: "Quantidade", type: "decimal" },
      { name: "unit", label: "Unidade", type: "text", suggestions: ["kg", "g", "un", "pct", "cx", "L", "fardo", "dúzia"] },
      { name: "estimated_cents", label: "Preço estimado (R$)", type: "money" },
      { name: "paid_cents", label: "Preço pago (R$)", type: "money" },
      {
        name: "status",
        label: "Status",
        type: "select",
        required: true,
        options: [
          { value: "pendente", label: "Pendente" },
          { value: "comprado", label: "Comprado" },
        ],
      },
      { name: "buyer", label: "Responsável pela compra", type: "text" },
    ],
  },
  schedule_items: {
    label: "atividade",
    fields: [
      { name: "day", label: "Dia", type: "select", required: true, dynamicOptions: "date" },
      { name: "time", label: "Horário", type: "text", placeholder: "ex.: 10:00 ou A definir" },
      { name: "activity", label: "Atividade", type: "text", required: true },
      { name: "description", label: "Descrição", type: "textarea" },
      { name: "responsible", label: "Responsável", type: "text" },
      { name: "notes", label: "Observações", type: "textarea" },
    ],
  },
  day_notes: {
    label: "título do dia",
    key: "day",
    fields: [
      { name: "day", label: "Dia", type: "hidden", required: true },
      { name: "title", label: "Título do dia", type: "text", required: true },
    ],
  },
  tasks: {
    label: "tarefa",
    fields: [
      { name: "title", label: "Tarefa", type: "text", required: true },
      { name: "category", label: "Categoria", type: "text", suggestions: TASK_CATEGORIES },
      { name: "responsible", label: "Responsável", type: "text" },
      { name: "day", label: "Data", type: "date" },
      { name: "status", label: "Status", type: "select", required: true, options: TASK_STATUS },
      { name: "notes", label: "Observações", type: "textarea" },
    ],
  },
  games: {
    label: "brincadeira",
    fields: [
      { name: "name", label: "Nome da brincadeira", type: "text", required: true },
      { name: "description", label: "Descrição", type: "textarea" },
      { name: "materials", label: "Materiais necessários", type: "textarea" },
      { name: "responsible", label: "Responsável", type: "text" },
      { name: "planned_time", label: "Horário previsto", type: "text", placeholder: "ex.: Sábado, 16:00" },
    ],
  },
  albums: {
    label: "álbum",
    fields: [
      { name: "name", label: "Nome do álbum", type: "text", required: true },
      { name: "description", label: "Descrição", type: "textarea" },
      { name: "album_date", label: "Data", type: "date" },
    ],
  },
  gallery_photos: {
    label: "foto",
    fields: [
      { name: "caption", label: "Legenda", type: "text" },
      { name: "album_id", label: "Álbum", type: "select", dynamicOptions: "uuid" },
      { name: "taken_on", label: "Data da foto", type: "date" },
    ],
  },
  property_photos: {
    label: "foto da chácara",
    fields: [
      { name: "caption", label: "Legenda", type: "text" },
      { name: "sort_order", label: "Ordem", type: "int" },
    ],
  },
};

export const SETTINGS_FIELDS: Field[] = [
  { name: "trip_name", label: "Nome da viagem", type: "text", required: true },
  { name: "start_date", label: "Data de início", type: "date", required: true },
  { name: "end_date", label: "Data de término", type: "date", required: true },
  { name: "location_label", label: "Local", type: "text" },
  { name: "expected_participants", label: "Participantes previstos", type: "int", required: true, min: 0, max: 1000 },
  {
    name: "first_due_date",
    label: "Vencimento da 1ª parcela",
    type: "date",
    help: "As demais parcelas vencem no mesmo dia dos meses seguintes.",
  },
  { name: "welcome_message", label: "Mensagem de boas-vindas (página inicial)", type: "textarea" },
];

export const PROPERTY_FIELDS: Field[] = [
  { name: "name", label: "Nome da propriedade", type: "text" },
  { name: "address", label: "Endereço completo", type: "textarea" },
  { name: "description", label: "Descrição do imóvel", type: "textarea" },
  { name: "bedrooms", label: "Quartos", type: "text" },
  { name: "beds", label: "Camas", type: "text" },
  { name: "bathrooms", label: "Banheiros", type: "text" },
  { name: "guests", label: "Capacidade de hóspedes", type: "text" },
  { name: "pool", label: "Piscina", type: "text" },
  { name: "barbecue", label: "Churrasqueira", type: "text" },
  { name: "kitchen", label: "Cozinha e utensílios", type: "textarea" },
  { name: "parking", label: "Estacionamento", type: "text" },
  { name: "wifi", label: "Wi-Fi", type: "text" },
  { name: "amenities", label: "Demais comodidades (uma por linha)", type: "textarea" },
  { name: "rules", label: "Regras da propriedade", type: "textarea" },
  { name: "check_in", label: "Check-in", type: "text" },
  { name: "check_out", label: "Check-out", type: "text" },
  { name: "important_info", label: "Informações importantes para os hóspedes", type: "textarea" },
  { name: "family_notes", label: "Observações da família", type: "textarea" },
  { name: "airbnb_url", label: "Link do anúncio no Airbnb", type: "text" },
];
