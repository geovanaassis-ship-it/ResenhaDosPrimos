import type { Metadata } from "next";
import { ShoppingBasket } from "lucide-react";
import { DeleteButton } from "@/components/DeleteButton";
import { EntityForm } from "@/components/EntityForm";
import { Chip, Empty, MultiLine, PageHeader, ProgressBar, SectionTitle, Stat } from "@/components/ui";
import { isAdmin } from "@/lib/auth";
import { getBudgetItems, getMeals, getSettings, getShoppingItems } from "@/lib/data";
import { budgetByKind } from "@/lib/finance";
import { MEAL_TYPES } from "@/lib/entities";
import { formatBRL, percent, sumCents } from "@/lib/money";
import { formatDayMonth, formatWeekday, tripDayOptions } from "@/lib/dates";

export const metadata: Metadata = { title: "Alimentação e compras" };

export default async function AlimentacaoPage() {
  const [settings, meals, items, budget, admin] = await Promise.all([
    getSettings(), getMeals(), getShoppingItems(), getBudgetItems(), isAdmin(),
  ]);
  const days = tripDayOptions(settings.start_date, settings.end_date);
  const dayOptions = { day: days };
  const foodBudget = budgetByKind(budget, "alimentacao");
  const foodItem = budget.find((b) => b.kind === "alimentacao");
  const estimated = sumCents(items.map((i) => i.estimated_cents));
  const spent = sumCents(items.map((i) => i.paid_cents));
  const available = foodBudget - spent;
  const bought = items.filter((i) => i.status === "comprado").length;

  const categories = [...new Set(items.map((i) => i.category || "Outros"))].sort((a, b) => a.localeCompare(b, "pt-BR"));

  return (
    <div>
      <PageHeader title="Alimentação e compras" intro="Cardápio dos três dias e a lista do mercado." />

      <nav aria-label="Dias" className="-mx-4 mb-2 flex gap-2 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0">
        {days.map((d) => (
          <a key={d.value} href={`#dia-${d.value}`} className="btn-secondary min-h-10 shrink-0 px-4 text-sm">{d.label}</a>
        ))}
        <a href="#compras" className="btn-secondary min-h-10 shrink-0 px-4 text-sm"><ShoppingBasket size={16} /> Lista de compras</a>
      </nav>

      {days.map((d) => {
        const dayMeals = meals.filter((m) => m.day === d.value);
        return (
          <section key={d.value} id={`dia-${d.value}`} className="scroll-mt-20">
            <SectionTitle actions={admin ? <EntityForm entity="meals" values={{ day: d.value }} dynamicOptions={dayOptions} label="Adicionar prato" /> : null}>
              {formatWeekday(d.value)}, {formatDayMonth(d.value)}
            </SectionTitle>
            {dayMeals.length === 0 ? (
              <Empty>Cardápio a definir.</Empty>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {MEAL_TYPES.filter((t) => dayMeals.some((m) => m.meal_type === t.value)).map((t) => (
                  <div key={t.value} className="card">
                    <h3 className="mb-2 font-bold text-sage-dark">{t.label}</h3>
                    <ul className="grid gap-3">
                      {dayMeals.filter((m) => m.meal_type === t.value).map((m) => (
                        <li key={m.id} className="border-t border-line pt-2 first:border-0 first:pt-0">
                          <div className="flex items-start justify-between gap-2">
                            <p className="font-semibold">{m.dish}</p>
                            {admin ? (
                              <span className="-mr-2 -mt-1 flex shrink-0">
                                <EntityForm entity="meals" id={m.id} values={m} dynamicOptions={dayOptions} />
                                <DeleteButton entity="meals" id={m.id} what={`"${m.dish}"`} />
                              </span>
                            ) : null}
                          </div>
                          {m.ingredients ? <MultiLine text={m.ingredients} className="text-sm text-ink-soft" /> : null}
                          {m.notes ? <MultiLine text={m.notes} className="mt-1 text-sm italic text-ink-soft" /> : null}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}
          </section>
        );
      })}

      <section id="compras" className="scroll-mt-20">
        <SectionTitle actions={admin ? (
          <>
            {foodItem ? <EntityForm entity="budget_items" id={foodItem.id} values={foodItem} variant="inline" label="Alterar orçamento" title="Orçamento de alimentação" /> : null}
            <EntityForm entity="shopping_items" values={{ status: "pendente" }} label="Adicionar item" />
          </>
        ) : null}>
          Lista de compras
        </SectionTitle>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat label="Orçamento de alimentação" value={formatBRL(foodBudget)} />
          <Stat label="Estimativa da lista" value={formatBRL(estimated)} hint={estimated > foodBudget ? "Acima do orçamento" : undefined} />
          <Stat label="Já gasto" value={formatBRL(spent)} tone="green" />
          <Stat label="Disponível" value={formatBRL(available)} tone={available < 0 ? "alert" : "default"} />
        </div>
        <div className="mt-3"><ProgressBar value={percent(spent, foodBudget)} label="Orçamento de alimentação utilizado" /></div>
        <p className="mt-2 text-sm text-ink-soft">{bought} de {items.length} itens comprados.</p>

        {items.length === 0 ? (
          <div className="mt-4"><Empty>A lista de compras ainda está vazia.</Empty></div>
        ) : (
          <div className="mt-4 grid gap-4">
            {categories.map((cat) => (
              <div key={cat}>
                <h3 className="mb-2 font-bold text-ink-soft">{cat}</h3>
                <ul className="grid gap-2">
                  {items.filter((i) => (i.category || "Outros") === cat).map((i) => (
                    <li key={i.id} className={`card flex items-start gap-3 py-3 ${i.status === "comprado" ? "bg-sage-light/40" : ""}`}>
                      <span aria-hidden className={`mt-1 size-4 shrink-0 rounded-full border-2 ${i.status === "comprado" ? "border-sage-dark bg-sage-dark" : "border-sage"}`} />
                      <div className="min-w-0 flex-1">
                        <p className={`font-semibold ${i.status === "comprado" ? "text-ink-soft line-through decoration-sage" : ""}`}>
                          {i.name}
                          {i.quantity != null ? <span className="font-normal text-ink-soft"> ({Number(i.quantity).toLocaleString("pt-BR")} {i.unit ?? ""})</span> : null}
                        </p>
                        <p className="mt-0.5 flex flex-wrap gap-x-3 text-sm text-ink-soft">
                          {i.estimated_cents != null ? <span>Estimado {formatBRL(i.estimated_cents)}</span> : null}
                          {i.paid_cents != null ? <span className="text-sage-dark">Pago {formatBRL(i.paid_cents)}</span> : null}
                          {i.buyer ? <span>Compra: {i.buyer}</span> : null}
                        </p>
                      </div>
                      <Chip tone={i.status === "comprado" ? "solid" : "warn"}>{i.status === "comprado" ? "Comprado" : "Pendente"}</Chip>
                      {admin ? (
                        <span className="-my-1 flex shrink-0">
                          <EntityForm entity="shopping_items" id={i.id} values={i} />
                          <DeleteButton entity="shopping_items" id={i.id} what={`"${i.name}"`} />
                        </span>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
