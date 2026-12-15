import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { ActionButton } from "@/components/ActionButton";
import { DeleteButton } from "@/components/DeleteButton";
import { EntityForm } from "@/components/EntityForm";
import { InstallmentStatusChip, ParticipantStatusChip } from "@/components/StatusChip";
import { Empty, MultiLine, ProgressBar, SectionTitle, Stat } from "@/components/ui";
import { payNextInstallment } from "@/app/actions";
import { isAdmin } from "@/lib/auth";
import { loadFinance } from "@/lib/data";
import { PARTICIPANT_CATEGORIES } from "@/lib/entities";
import { isUuid } from "@/lib/parse-form";
import { formatBRL, percent } from "@/lib/money";
import { formatDateShort } from "@/lib/dates";

export const metadata: Metadata = { title: "Histórico do participante" };

export default async function ParticipantPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const [f, admin] = await Promise.all([loadFinance(), isAdmin()]);
  const plan = f.plans.find((p) => p.participant.id === id);
  if (!plan) notFound();
  const p = plan.participant;
  const cat = PARTICIPANT_CATEGORIES.find((c) => c.value === p.category)?.label;
  const scenarioOptions = f.scenarios.map((s) => ({ value: s.id, label: s.name }));

  return (
    <div>
      <Link href="/participantes" className="btn-ghost -ml-3 mb-2 text-sm"><ArrowLeft size={17} /> Participantes</Link>
      <header className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold text-sage-dark">{p.full_name}</h1>
          <p className="mt-1 text-ink-soft">
            {cat}
            {plan.scenario && p.is_payer ? `. Divisão: ${plan.scenario.name}` : ""}
            {plan.source === "manual" ? ". Valor definido manualmente" : ""}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <ParticipantStatusChip status={plan.status} />
          {admin ? (
            <>
              <EntityForm entity="participants" id={p.id} values={p} dynamicOptions={{ scenario_id: scenarioOptions }} />
              <DeleteButton entity="participants" id={p.id} what={`${p.full_name} e todo o histórico de pagamentos`} />
            </>
          ) : null}
        </div>
      </header>

      <div className="grid grid-cols-3 gap-3">
        <Stat label="Valor total" value={formatBRL(plan.totalCents)} />
        <Stat label="Pago" value={formatBRL(plan.paidCents)} tone="green" />
        <Stat label="Pendente" value={formatBRL(plan.pendingCents)} tone={plan.overdueCount ? "alert" : "default"} />
      </div>
      {plan.totalCents > 0 ? <div className="mt-3"><ProgressBar value={percent(plan.paidCents, plan.totalCents)} label="Percentual pago" /></div> : null}
      {p.notes ? <MultiLine text={p.notes} className="card-soft mt-4" /> : null}

      {admin && plan.totalCents > 0 ? (
        <div className="mt-6 flex flex-wrap gap-2">
          {plan.nextDue ? (
            <ActionButton action={payNextInstallment.bind(null, p.id, undefined)} className="btn-primary"
              confirmText={`Registrar o pagamento da parcela ${plan.nextDue.number} (${formatBRL(plan.nextDue.amountCents - plan.nextDue.paidCents)}) com a data de hoje?`}>
              Marcar parcela {plan.nextDue.number} como paga
            </ActionButton>
          ) : null}
          <EntityForm entity="payments" label="Registrar outro valor" variant="inline"
            values={{ participant_id: p.id }} dynamicOptions={{ participant_id: [{ value: p.id, label: p.full_name }] }} />
        </div>
      ) : null}

      <SectionTitle>Parcelas</SectionTitle>
      {plan.installments.length === 0 ? (
        <Empty>
          {plan.status === "nao_pagante" ? "Este participante não está incluído na divisão." : "O valor ainda não foi definido. Escolha a divisão oficial na página Financeiro."}
        </Empty>
      ) : (
        <ol className="grid gap-2 sm:grid-cols-2">
          {plan.installments.map((i) => (
            <li key={i.number} className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 ${i.status === "paga" ? "border-sage/40 bg-sage-light/60" : i.status === "atrasada" ? "border-alert/30 bg-alert-soft/50" : "border-line bg-white"}`}>
              <div>
                <p className="font-semibold">Parcela {i.number}</p>
                <p className="text-sm text-ink-soft">Vencimento {formatDateShort(i.dueDate)}</p>
              </div>
              <div className="text-right">
                <p className="font-semibold tabular-nums">{formatBRL(i.amountCents)}</p>
                <InstallmentStatusChip status={i.status} />
                {i.status === "parcial" || (i.status === "atrasada" && i.paidCents > 0) ? (
                  <p className="text-xs text-ink-soft">pago {formatBRL(i.paidCents)}</p>
                ) : null}
              </div>
            </li>
          ))}
        </ol>
      )}

      <SectionTitle>Histórico de pagamentos</SectionTitle>
      {plan.payments.length === 0 ? (
        <Empty>Nenhum pagamento registrado ainda.</Empty>
      ) : (
        <ul className="grid gap-2">
          {plan.payments.map((pay) => (
            <li key={pay.id} className="card flex items-center justify-between gap-3 py-3">
              <div>
                <p className="font-semibold tabular-nums">{formatBRL(pay.amount_cents)}</p>
                <p className="text-sm text-ink-soft">
                  {formatDateShort(pay.paid_on)}{pay.installment_number ? `, parcela ${pay.installment_number}` : ""}
                </p>
                {pay.notes ? <p className="mt-1 text-sm">{pay.notes}</p> : null}
              </div>
              {admin ? (
                <div className="flex">
                  <EntityForm entity="payments" id={pay.id} values={pay} dynamicOptions={{ participant_id: [{ value: p.id, label: p.full_name }] }} />
                  <DeleteButton entity="payments" id={pay.id} what={`o pagamento de ${formatBRL(pay.amount_cents)}`} />
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      )}
      <p className="mt-4 text-xs text-ink-soft">Os pagamentos quitam as parcelas em ordem, da primeira para a última.</p>
    </div>
  );
}
