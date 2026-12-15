import { splitCents, sumCents } from "./money";
import { addMonthsISO } from "./dates";
import type { BudgetItem, Participant, Payment, Scenario, TripSettings } from "./types";

// ---------------------------------------------------------------------
// Orçamento
// ---------------------------------------------------------------------

export function budgetTotal(items: Pick<BudgetItem, "amount_cents">[]): number {
  return sumCents(items.map((i) => i.amount_cents));
}

export function budgetByKind(items: Pick<BudgetItem, "amount_cents" | "kind">[], kind: BudgetItem["kind"]): number {
  return sumCents(items.filter((i) => i.kind === kind).map((i) => i.amount_cents));
}

// ---------------------------------------------------------------------
// Cenários
// ---------------------------------------------------------------------

export type AmountGroup = { amountCents: number; count: number };

/** Agrupa valores iguais: [4543 x5, 4542 x5]. Ordenado do maior para o menor. */
export function groupAmounts(values: number[]): AmountGroup[] {
  const map = new Map<number, number>();
  for (const v of values) map.set(v, (map.get(v) ?? 0) + 1);
  return [...map.entries()].sort((a, b) => b[0] - a[0]).map(([amountCents, count]) => ({ amountCents, count }));
}

export type ScenarioSummary = {
  scenario: Scenario;
  totalCents: number;
  payers: number;
  installments: number;
  /** Valor individual de cada pagante (soma = total). */
  shares: number[];
  shareGroups: AmountGroup[];
  /** Parcelas mensais de cada pagante (soma de todas = total). */
  monthlyGroups: AmountGroup[];
  /** Média exata (pode ter fração de centavo) — apenas para exibição. */
  averageShareCents: number;
  averageMonthlyCents: number;
  /** Conferência: soma de todas as parcelas de todos os pagantes. */
  checkSumCents: number;
};

export function scenarioTotal(scenario: Scenario, budgetTotalCents: number): number {
  return scenario.total_override_cents ?? budgetTotalCents;
}

export function summarizeScenario(scenario: Scenario, budgetTotalCents: number): ScenarioSummary {
  const totalCents = scenarioTotal(scenario, budgetTotalCents);
  const payers = Math.max(1, scenario.payers_count);
  const installments = Math.max(1, scenario.installments);
  const shares = splitCents(totalCents, payers);
  const allInstallments = shares.flatMap((s) => splitCents(s, installments));
  return {
    scenario,
    totalCents,
    payers,
    installments,
    shares,
    shareGroups: groupAmounts(shares),
    monthlyGroups: groupAmounts(allInstallments),
    averageShareCents: totalCents / payers,
    averageMonthlyCents: totalCents / payers / installments,
    checkSumCents: sumCents(allInstallments),
  };
}

// ---------------------------------------------------------------------
// Plano individual de cada participante
// ---------------------------------------------------------------------

export type InstallmentStatus = "paga" | "parcial" | "atrasada" | "a_vencer";

export type InstallmentInfo = {
  number: number;
  amountCents: number;
  dueDate: string | null;
  paidCents: number;
  status: InstallmentStatus;
};

export type ParticipantStatus = "quitado" | "atrasado" | "em_andamento" | "nao_iniciado" | "sem_valor" | "nao_pagante";

export type ParticipantPlan = {
  participant: Participant;
  scenario: Scenario | null;
  /** O valor veio do cenário ou foi definido manualmente. */
  source: "cenario" | "manual" | "nenhum";
  totalCents: number;
  paidCents: number;
  pendingCents: number;
  installments: InstallmentInfo[];
  status: ParticipantStatus;
  overdueCount: number;
  paidInstallments: number;
  nextDue: InstallmentInfo | null;
  payments: Payment[];
};

export type ScenarioWarning = { scenario: Scenario; registeredPayers: number; expectedPayers: number };

export type FinanceOverview = {
  plans: ParticipantPlan[];
  expectedCents: number;
  receivedCents: number;
  pendingCents: number;
  paidInstallments: number;
  overdueInstallments: number;
  nextDueDate: string | null;
  warnings: ScenarioWarning[];
};

/**
 * Monta as parcelas de um valor total e marca o que já foi pago.
 * Pagamentos são somados e cobrem as parcelas em ordem (da 1ª para a última),
 * assim o controle continua correto mesmo que o valor total seja alterado depois.
 */
export function buildInstallments(
  totalCents: number,
  installmentsCount: number,
  firstDueDate: string | null,
  paidCents: number,
  today: string,
): InstallmentInfo[] {
  if (totalCents <= 0) return [];
  const amounts = splitCents(totalCents, Math.max(1, installmentsCount));
  let remainingPaid = paidCents;
  return amounts.map((amountCents, i) => {
    const covered = Math.max(0, Math.min(amountCents, remainingPaid));
    remainingPaid -= covered;
    const dueDate = firstDueDate ? addMonthsISO(firstDueDate, i) : null;
    let status: InstallmentStatus;
    if (covered >= amountCents) status = "paga";
    else if (dueDate && dueDate < today) status = "atrasada";
    else if (covered > 0) status = "parcial";
    else status = "a_vencer";
    return { number: i + 1, amountCents, dueDate, paidCents: covered, status };
  });
}

function byOrder(a: Participant, b: Participant) {
  return a.sort_order - b.sort_order || a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id);
}

export function computeFinance(params: {
  participants: Participant[];
  payments: Payment[];
  scenarios: Scenario[];
  settings: Pick<TripSettings, "official_scenario_id" | "first_due_date">;
  budgetTotalCents: number;
  today: string;
}): FinanceOverview {
  const { participants, payments, scenarios, settings, budgetTotalCents, today } = params;
  const scenarioById = new Map(scenarios.map((s) => [s.id, s]));
  const official = settings.official_scenario_id ? scenarioById.get(settings.official_scenario_id) ?? null : null;

  const effectiveScenario = (p: Participant) =>
    (p.scenario_id ? scenarioById.get(p.scenario_id) : null) ?? official;

  // Distribui o valor de cada cenário entre seus pagantes (sem valor manual), em ordem.
  const shareByParticipant = new Map<string, number>();
  const warnings: ScenarioWarning[] = [];
  for (const scenario of scenarios) {
    const members = participants
      .filter((p) => p.is_payer && p.custom_total_cents == null && effectiveScenario(p)?.id === scenario.id)
      .sort(byOrder);
    if (members.length === 0) continue;
    const shares = splitCents(scenarioTotal(scenario, budgetTotalCents), Math.max(1, scenario.payers_count));
    members.forEach((p, i) => shareByParticipant.set(p.id, shares[Math.min(i, shares.length - 1)]));
    // Considera também quem tem valor manual no cenário para a conferência de quantidade.
    const registered = participants.filter((p) => p.is_payer && effectiveScenario(p)?.id === scenario.id).length;
    if (registered !== scenario.payers_count) {
      warnings.push({ scenario, registeredPayers: registered, expectedPayers: scenario.payers_count });
    }
  }

  const paymentsByParticipant = new Map<string, Payment[]>();
  for (const pay of payments) {
    const list = paymentsByParticipant.get(pay.participant_id) ?? [];
    list.push(pay);
    paymentsByParticipant.set(pay.participant_id, list);
  }

  const plans: ParticipantPlan[] = [...participants].sort(byOrder).map((participant) => {
    const scenario = effectiveScenario(participant);
    const myPayments = (paymentsByParticipant.get(participant.id) ?? []).sort((a, b) =>
      a.paid_on.localeCompare(b.paid_on) || a.created_at.localeCompare(b.created_at),
    );
    const paidCents = sumCents(myPayments.map((p) => p.amount_cents));

    let source: ParticipantPlan["source"] = "nenhum";
    let totalCents = 0;
    if (participant.custom_total_cents != null) {
      source = "manual";
      totalCents = participant.custom_total_cents;
    } else if (participant.is_payer && scenario) {
      source = "cenario";
      totalCents = shareByParticipant.get(participant.id) ?? 0;
    }

    const installments = buildInstallments(totalCents, scenario?.installments ?? 10, settings.first_due_date, paidCents, today);
    const overdueCount = installments.filter((i) => i.status === "atrasada").length;
    const paidInstallments = installments.filter((i) => i.status === "paga").length;
    const nextDue = installments.find((i) => i.status !== "paga") ?? null;

    let status: ParticipantStatus;
    if (!participant.is_payer && participant.custom_total_cents == null) status = "nao_pagante";
    else if (totalCents <= 0) status = "sem_valor";
    else if (paidCents >= totalCents) status = "quitado";
    else if (overdueCount > 0) status = "atrasado";
    else if (paidCents > 0) status = "em_andamento";
    else status = "nao_iniciado";

    return {
      participant,
      scenario,
      source,
      totalCents,
      paidCents,
      pendingCents: Math.max(0, totalCents - paidCents),
      installments,
      status,
      overdueCount,
      paidInstallments,
      nextDue,
      payments: myPayments,
    };
  });

  const expectedCents = sumCents(plans.map((p) => p.totalCents));
  const receivedCents = sumCents(payments.map((p) => p.amount_cents));
  const pendingCents = sumCents(plans.map((p) => p.pendingCents));
  const paidInstallments = sumCents(plans.map((p) => p.paidInstallments));
  const overdueInstallments = sumCents(plans.map((p) => p.overdueCount));

  // Próxima data de pagamento: o vencimento mais próximo (a partir de hoje) ainda não pago.
  const upcoming = plans
    .flatMap((p) => p.installments)
    .filter((i) => i.status !== "paga" && i.dueDate && i.dueDate >= today)
    .map((i) => i.dueDate as string)
    .sort();
  let nextDueDate = upcoming[0] ?? null;
  if (!nextDueDate && settings.first_due_date && plans.every((p) => p.totalCents === 0)) {
    // Sem participantes com valor: usa o calendário configurado.
    const count = official?.installments ?? 10;
    for (let i = 0; i < count; i++) {
      const d = addMonthsISO(settings.first_due_date, i);
      if (d >= today) { nextDueDate = d; break; }
    }
  }

  return { plans, expectedCents, receivedCents, pendingCents, paidInstallments, overdueInstallments, nextDueDate, warnings };
}

export const PARTICIPANT_STATUS_LABEL: Record<ParticipantStatus, string> = {
  quitado: "Quitado",
  atrasado: "Em atraso",
  em_andamento: "Em andamento",
  nao_iniciado: "Não iniciado",
  sem_valor: "Sem valor definido",
  nao_pagante: "Não pagante",
};

export const INSTALLMENT_STATUS_LABEL: Record<InstallmentStatus, string> = {
  paga: "Paga",
  parcial: "Parcial",
  atrasada: "Atrasada",
  a_vencer: "A vencer",
};
