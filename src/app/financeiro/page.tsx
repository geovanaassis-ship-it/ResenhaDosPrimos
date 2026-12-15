import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle, CalendarClock, CheckCircle2, HandCoins, Receipt, Target } from "lucide-react";
import { ActionButton } from "@/components/ActionButton";
import { DeleteButton } from "@/components/DeleteButton";
import { EntityForm } from "@/components/EntityForm";
import { CountBars, MonthlyChart, type MonthBar } from "@/components/charts";
import { ParticipantStatusChip } from "@/components/StatusChip";
import { Chip, Empty, PageHeader, ProgressBar, SectionTitle, Stat } from "@/components/ui";
import { setOfficialScenario, syncScenarioPayers } from "@/app/actions";
import { isAdmin } from "@/lib/auth";
import { getBudgetHistory, loadFinance } from "@/lib/data";
import { BUDGET_KINDS } from "@/lib/entities";
import { PARTICIPANT_STATUS_LABEL, summarizeScenario, type AmountGroup, type ParticipantStatus } from "@/lib/finance";
import { formatBRL, percent } from "@/lib/money";
import { addMonthsISO, formatDateShort, formatDateTime } from "@/lib/dates";

export const metadata: Metadata = { title: "Financeiro" };

const monthFmt = new Intl.DateTimeFormat("pt-BR", { month: "short", year: "2-digit", timeZone: "UTC" });

function Groups({ groups, suffix }: { groups: AmountGroup[]; suffix?: string }) {
  if (groups.length === 1) return <>{formatBRL(groups[0].amountCents)}{suffix}</>;
  return (
    <>
      {groups.map((g, i) => (
        <span key={g.amountCents} className="block">
          {i === 0 ? "" : "ou "}{formatBRL(g.amountCents)}{suffix}
          <span className="text-sm font-normal text-ink-soft"> ({g.count}×)</span>
        </span>
      ))}
    </>
  );
}

export default async function FinanceiroPage() {
  const [f, admin, history] = await Promise.all([loadFinance(), isAdmin(), getBudgetHistory()]);
  const s = f.settings;
  const kindLabel = Object.fromEntries(BUDGET_KINDS.map((k) => [k.value, k.label]));
  const pct = percent(f.receivedCents, f.expectedCents);

  // Gráfico mensal: previsto (parcelas que vencem no mês) x recebido (pagamentos no mês)
  const months = new Map<string, MonthBar>();
  const ensure = (iso: string) => {
    const key = iso.slice(0, 7);
    if (!months.has(key)) months.set(key, { key, label: monthFmt.format(new Date(`${key}-15T12:00:00Z`)).replace(". de ", "/").replace(".", ""), expected: 0, received: 0 });
    return months.get(key)!;
  };
  if (s.first_due_date) {
    const n = Math.max(1, ...f.scenarios.map((x) => x.installments), 1);
    for (let i = 0; i < n; i++) ensure(addMonthsISO(s.first_due_date, i));
  }
  for (const plan of f.plans) for (const inst of plan.installments) if (inst.dueDate) ensure(inst.dueDate).expected += inst.amountCents;
  for (const pay of f.payments) ensure(pay.paid_on).received += pay.amount_cents;
  const monthData = [...months.values()].sort((a, b) => a.key.localeCompare(b.key));

  const statusCounts = (Object.keys(PARTICIPANT_STATUS_LABEL) as ParticipantStatus[])
    .map((st) => ({ label: PARTICIPANT_STATUS_LABEL[st], count: f.plans.filter((p) => p.status === st).length }))
    .filter((r) => r.count > 0);

  const participantOptions = f.participants.map((p) => ({ value: p.id, label: p.full_name }));
  const registeredByScenario = (id: string) =>
    f.participants.filter((p) => p.is_payer && (p.scenario_id ?? s.official_scenario_id) === id).length;

  return (
    <div>
      <PageHeader
        title="Financeiro"
        intro="Orçamento, formas de divisão e o acompanhamento das parcelas. Os valores são calculados em centavos: a soma das parcelas fecha exatamente com o orçamento."
      />

      {/* Indicadores */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat icon={Target} label="Total previsto" value={formatBRL(f.expectedCents)} hint="Soma do valor de cada participante" />
        <Stat icon={HandCoins} label="Total recebido" value={formatBRL(f.receivedCents)} tone="green" />
        <Stat icon={Receipt} label="Total pendente" value={formatBRL(f.pendingCents)} />
        <Stat icon={CheckCircle2} label="Arrecadado" value={`${pct.toLocaleString("pt-BR")}%`} hint={<ProgressBar value={pct} label="Percentual arrecadado" />} />
      </div>

      {f.expectedCents !== f.budgetTotalCents && f.participants.length > 0 ? (
        <p className="mt-3 flex gap-2 rounded-xl bg-warn-soft px-3 py-2 text-sm text-warn">
          <AlertTriangle size={18} className="mt-0.5 shrink-0" />
          O total previsto dos participantes ({formatBRL(f.expectedCents)}) é diferente do orçamento ({formatBRL(f.budgetTotalCents)}).
          Isso acontece enquanto o cadastro de participantes não corresponde à quantidade de pagantes do cenário.
        </p>
      ) : null}

      {/* Orçamento */}
      <SectionTitle id="orcamento" actions={admin ? <EntityForm entity="budget_items" label="Adicionar despesa" /> : null}>
        Orçamento
      </SectionTitle>
      <div className="card overflow-hidden p-0 sm:p-0">
        <table className="w-full text-left">
          <thead className="bg-beige-soft text-sm text-ink-soft">
            <tr><th className="px-4 py-2.5 font-medium">Descrição</th><th className="px-4 py-2.5 text-right font-medium">Valor</th>{admin ? <th className="w-24" /> : null}</tr>
          </thead>
          <tbody>
            {f.budget.map((b) => (
              <tr key={b.id} className="border-t border-line">
                <td className="px-4 py-3">
                  <p className="font-medium">{b.description}</p>
                  <p className="text-xs text-ink-soft">{kindLabel[b.kind]}{b.notes ? `. ${b.notes}` : ""}</p>
                </td>
                <td className="px-4 py-3 text-right tabular-nums">{formatBRL(b.amount_cents)}</td>
                {admin ? (
                  <td className="px-2 text-right whitespace-nowrap">
                    <EntityForm entity="budget_items" id={b.id} values={b} />
                    <DeleteButton entity="budget_items" id={b.id} what={`a despesa "${b.description}"`} />
                  </td>
                ) : null}
              </tr>
            ))}
            <tr className="border-t-2 border-sage-dark/30 bg-sage-light/50 font-bold">
              <td className="px-4 py-3">Total estimado</td>
              <td className="px-4 py-3 text-right tabular-nums">{formatBRL(f.budgetTotalCents)}</td>
              {admin ? <td /> : null}
            </tr>
          </tbody>
        </table>
      </div>
      {history.length > 0 ? (
        <details className="mt-3 text-sm">
          <summary className="cursor-pointer font-medium text-sage-dark">Histórico de alterações do orçamento</summary>
          <ul className="mt-2 grid gap-1.5">
            {history.map((h) => (
              <li key={h.id} className="rounded-xl bg-white px-3 py-2">
                <span className="text-ink-soft">{formatDateTime(h.changed_at)}: </span>
                <strong>{h.description}</strong>{" "}
                {h.action === "criado" ? <>incluída com {formatBRL(h.new_amount_cents)}</> :
                 h.action === "excluido" ? <>excluída (era {formatBRL(h.old_amount_cents)})</> :
                 <>alterada de {formatBRL(h.old_amount_cents)} para {formatBRL(h.new_amount_cents)}</>}
              </li>
            ))}
          </ul>
        </details>
      ) : null}

      {/* Cenários */}
      <SectionTitle id="cenarios" actions={admin ? <EntityForm entity="scenarios" label="Novo cenário" values={{ installments: 10 }} /> : null}>
        Formas de divisão
      </SectionTitle>
      <p className="mb-4 max-w-2xl text-ink-soft">
        São alternativas para comparar, não cobranças somadas.{" "}
        {s.official_scenario_id ? "A opção marcada como oficial é a usada no controle de parcelas." : "A forma oficial ainda não foi escolhida."}
      </p>
      <div className="grid gap-3 md:grid-cols-3">
        {f.scenarios.map((sc) => {
          const sum = summarizeScenario(sc, f.budgetTotalCents);
          const official = sc.id === s.official_scenario_id;
          const registered = registeredByScenario(sc.id);
          return (
            <article key={sc.id} className={`flex flex-col rounded-2xl border p-5 ${official ? "border-sage-dark bg-sage-light/60 ring-1 ring-sage-dark" : "border-line bg-white"}`}>
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-lg font-bold">{sc.name}</h3>
                {official ? <Chip tone="solid">Oficial</Chip> : null}
              </div>
              {sc.description ? <p className="mt-1 text-sm text-ink-soft">{sc.description}</p> : null}
              <dl className="mt-4 grid gap-3">
                <div>
                  <dt className="text-sm text-ink-soft">Valor por pessoa</dt>
                  <dd className="font-display text-2xl font-bold tabular-nums text-sage-dark"><Groups groups={sum.shareGroups} /></dd>
                </div>
                <div>
                  <dt className="text-sm text-ink-soft">Por mês, em {sum.installments}×</dt>
                  <dd className="text-lg font-semibold tabular-nums"><Groups groups={sum.monthlyGroups.length <= 2 ? sum.monthlyGroups : sum.monthlyGroups.slice(0, 2)} /></dd>
                </div>
                <div className="grid grid-cols-2 gap-2 border-t border-line pt-3 text-sm">
                  <div><dt className="text-ink-soft">Pagantes</dt><dd className="font-semibold">{sum.payers}</dd></div>
                  <div><dt className="text-ink-soft">Total</dt><dd className="font-semibold tabular-nums">{formatBRL(sum.totalCents)}</dd></div>
                </div>
              </dl>
              <p className="mt-2 text-xs text-ink-soft">
                Média exata: {formatBRL(Math.round(sum.averageShareCents))} por pessoa. Conferência: {sum.payers} × parcelas = {formatBRL(sum.checkSumCents)}.
              </p>
              {admin ? (
                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-3">
                  {official ? (
                    <ActionButton action={setOfficialScenario.bind(null, null)} className="btn-secondary min-h-9 px-3 text-sm">Desmarcar oficial</ActionButton>
                  ) : (
                    <ActionButton action={setOfficialScenario.bind(null, sc.id)} className="btn-primary min-h-9 px-3 text-sm"
                      confirmText={`Usar "${sc.name}" como divisão oficial? Os valores dos participantes serão recalculados.`}>
                      Tornar oficial
                    </ActionButton>
                  )}
                  <EntityForm entity="scenarios" id={sc.id} values={sc} />
                  <DeleteButton entity="scenarios" id={sc.id} what={`o cenário "${sc.name}"`} />
                  {registered > 0 && registered !== sc.payers_count ? (
                    <ActionButton action={syncScenarioPayers.bind(null, sc.id, registered)} className="btn-ghost min-h-9 px-2 text-xs"
                      confirmText={`Alterar a quantidade de pagantes para ${registered}?`}>
                      Usar os {registered} cadastrados
                    </ActionButton>
                  ) : null}
                </div>
              ) : null}
            </article>
          );
        })}
      </div>
      {f.warnings.length > 0 ? (
        <ul className="mt-3 grid gap-2">
          {f.warnings.map((w) => (
            <li key={w.scenario.id} className="flex gap-2 rounded-xl bg-warn-soft px-3 py-2 text-sm text-warn">
              <AlertTriangle size={18} className="mt-0.5 shrink-0" />
              “{w.scenario.name}” prevê {w.expectedPayers} pagantes, mas há {w.registeredPayers} participante(s) cadastrados nele.
              {w.registeredPayers < w.expectedPayers ? " Cadastre os demais para que a soma feche o orçamento." : " Ajuste a quantidade de pagantes."}
            </li>
          ))}
        </ul>
      ) : null}

      {/* Acompanhamento */}
      <SectionTitle id="acompanhamento">Acompanhamento</SectionTitle>
      <div className="grid gap-3 lg:grid-cols-[2fr_1fr]">
        <div className="card min-w-0">
          <h3 className="mb-3 font-semibold">Mês a mês</h3>
          {monthData.length ? <MonthlyChart data={monthData} /> : <p className="text-ink-soft">Defina a data do primeiro vencimento para ver o calendário.</p>}
        </div>
        <div className="card min-w-0">
          <h3 className="mb-3 font-semibold">Situação dos participantes</h3>
          {statusCounts.length ? <CountBars rows={statusCounts} /> : <p className="text-ink-soft">Nenhum participante cadastrado.</p>}
          <p className="mt-4 flex items-center gap-2 border-t border-line pt-3 text-sm text-ink-soft">
            <CalendarClock size={16} />
            {s.first_due_date ? <>Vencimentos todo dia {Number(s.first_due_date.slice(8))}, a partir de {formatDateShort(s.first_due_date)}.</> : "Data de vencimento a definir."}
          </p>
          {admin ? <Link href="/admin#viagem" className="mt-1 inline-block text-sm font-semibold text-sage-dark underline">Alterar vencimento</Link> : null}
        </div>
      </div>

      {/* Controle de parcelas */}
      <SectionTitle
        id="parcelas"
        actions={admin && participantOptions.length ? (
          <EntityForm entity="payments" label="Registrar pagamento" dynamicOptions={{ participant_id: participantOptions }} />
        ) : null}
      >
        Parcelas por participante
      </SectionTitle>
      {f.plans.length === 0 ? (
        <Empty action={admin ? <Link href="/participantes" className="btn-primary">Cadastrar participantes</Link> : null}>
          Os participantes ainda não foram cadastrados.
        </Empty>
      ) : (
        <>
          {/* Desktop: tabela */}
          <div className="card hidden overflow-x-auto p-0 md:block">
            <table className="w-full text-left text-[0.95rem]">
              <thead className="bg-beige-soft text-sm text-ink-soft">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Participante</th>
                  <th className="px-4 py-2.5 text-right font-medium">Valor total</th>
                  <th className="px-4 py-2.5 text-right font-medium">Pago</th>
                  <th className="px-4 py-2.5 text-right font-medium">Pendente</th>
                  <th className="px-4 py-2.5 text-center font-medium">Parcelas</th>
                  <th className="px-4 py-2.5 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {f.plans.map((p) => (
                  <tr key={p.participant.id} className="border-t border-line hover:bg-offwhite">
                    <td className="px-4 py-3">
                      <Link href={`/participantes/${p.participant.id}`} className="font-medium text-sage-dark underline-offset-2 hover:underline">{p.participant.full_name}</Link>
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">{formatBRL(p.totalCents)}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{formatBRL(p.paidCents)}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{formatBRL(p.pendingCents)}</td>
                    <td className="px-4 py-3 text-center tabular-nums">{p.installments.length ? `${p.paidInstallments}/${p.installments.length}` : "—"}</td>
                    <td className="px-4 py-3"><ParticipantStatusChip status={p.status} /></td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-sage-dark/30 bg-sage-light/50 font-bold">
                  <td className="px-4 py-3">Total</td>
                  <td className="px-4 py-3 text-right tabular-nums">{formatBRL(f.expectedCents)}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{formatBRL(f.receivedCents)}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{formatBRL(f.pendingCents)}</td>
                  <td colSpan={2} />
                </tr>
              </tfoot>
            </table>
          </div>
          {/* Celular: cartões */}
          <ul className="grid gap-2 md:hidden">
            {f.plans.map((p) => (
              <li key={p.participant.id}>
                <Link href={`/participantes/${p.participant.id}`} className="card block">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-semibold">{p.participant.full_name}</p>
                    <ParticipantStatusChip status={p.status} />
                  </div>
                  <dl className="mt-2 grid grid-cols-3 gap-2 text-sm">
                    <div><dt className="text-ink-soft">Total</dt><dd className="font-semibold tabular-nums">{formatBRL(p.totalCents)}</dd></div>
                    <div><dt className="text-ink-soft">Pago</dt><dd className="font-semibold tabular-nums text-sage-dark">{formatBRL(p.paidCents)}</dd></div>
                    <div><dt className="text-ink-soft">Pendente</dt><dd className="font-semibold tabular-nums">{formatBRL(p.pendingCents)}</dd></div>
                  </dl>
                  {p.installments.length ? (
                    <div className="mt-3"><ProgressBar value={percent(p.paidCents, p.totalCents)} label={`Pagamento de ${p.participant.full_name}`} /></div>
                  ) : null}
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
