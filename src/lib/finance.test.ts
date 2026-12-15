import { describe, expect, it } from "vitest";
import { centsToInput, formatBRL, parseBRLToCents, splitCents, sumCents } from "./money";
import { buildInstallments, computeFinance, summarizeScenario } from "./finance";
import { addMonthsISO } from "./dates";
import type { Participant, Payment, Scenario } from "./types";

const TOTAL = 908500; // R$ 9.085,00

const scenario = (id: string, payers: number, installments = 10, override: number | null = null): Scenario => ({
  id, name: id, description: null, payers_count: payers, installments, total_override_cents: override, sort_order: 0,
});

describe("splitCents", () => {
  it("soma sempre exatamente o total", () => {
    for (const total of [0, 1, 99, 908500, 123457, 1000001]) {
      for (const parts of [1, 2, 3, 7, 9, 10, 20, 29, 31]) {
        const s = splitCents(total, parts);
        expect(s).toHaveLength(parts);
        expect(sumCents(s)).toBe(total);
        expect(Math.max(...s) - Math.min(...s)).toBeLessThanOrEqual(1);
      }
    }
  });

  it("distribui R$ 454,25 em 10 parcelas sem perder centavos (exemplo de R$ 45,425)", () => {
    const s = splitCents(45425, 10);
    expect(s.filter((v) => v === 4543)).toHaveLength(5);
    expect(s.filter((v) => v === 4542)).toHaveLength(5);
    expect(sumCents(s)).toBe(45425);
  });

  it("rejeita entradas inválidas", () => {
    expect(() => splitCents(10.5, 2)).toThrow();
    expect(() => splitCents(100, 0)).toThrow();
  });
});

describe("três cenários com o orçamento inicial de R$ 9.085,00", () => {
  it("Cenário 1 — por cabeça (29 pagantes)", () => {
    const s = summarizeScenario(scenario("c1", 29), TOTAL);
    expect(s.totalCents).toBe(TOTAL);
    expect(s.shareGroups).toEqual([{ amountCents: 31328, count: 17 }, { amountCents: 31327, count: 12 }]);
    expect(sumCents(s.shares)).toBe(TOTAL);
    expect(s.checkSumCents).toBe(TOTAL);
    // Parcela de R$ 31,33 (arredondada) aparece, e a soma total fecha.
    expect(s.monthlyGroups[0].amountCents).toBe(3133);
  });

  it("Cenário 2 — primos e agregados (20 pagantes)", () => {
    const s = summarizeScenario(scenario("c2", 20), TOTAL);
    expect(s.shareGroups).toEqual([{ amountCents: 45425, count: 20 }]);
    expect(s.monthlyGroups).toEqual([{ amountCents: 4543, count: 100 }, { amountCents: 4542, count: 100 }]);
    expect(s.checkSumCents).toBe(TOTAL);
  });

  it("Cenário 3 — primos pagantes (9 pagantes)", () => {
    const s = summarizeScenario(scenario("c3", 9), TOTAL);
    expect(s.shareGroups).toEqual([{ amountCents: 100945, count: 4 }, { amountCents: 100944, count: 5 }]);
    expect(s.checkSumCents).toBe(TOTAL);
    expect(Math.round(s.averageMonthlyCents)).toBe(10094);
  });

  it("recalcula quando o orçamento muda", () => {
    const novoTotal = TOTAL + 123456;
    for (const payers of [29, 20, 9]) {
      const s = summarizeScenario(scenario("x", payers), novoTotal);
      expect(s.totalCents).toBe(novoTotal);
      expect(s.checkSumCents).toBe(novoTotal);
    }
  });

  it("respeita o valor total próprio do cenário e outra quantidade de parcelas", () => {
    const s = summarizeScenario(scenario("x", 7, 12, 500000), TOTAL);
    expect(s.totalCents).toBe(500000);
    expect(s.checkSumCents).toBe(500000);
    expect(s.installments).toBe(12);
  });
});

describe("parcelas e pagamentos", () => {
  it("marca parcelas pagas em ordem e identifica atrasos", () => {
    const inst = buildInstallments(31328, 10, "2027-01-10", 3133 * 2, "2027-04-01");
    expect(inst[0].status).toBe("paga");
    expect(inst[1].status).toBe("paga");
    expect(inst[2].status).toBe("atrasada"); // venceu em 10/03
    expect(inst[3].status).toBe("a_vencer"); // vence em 10/04
    expect(sumCents(inst.map((i) => i.amountCents))).toBe(31328);
    expect(inst.map((i) => i.dueDate)).toContain("2027-10-10");
  });

  it("vencimento no dia 31 cai no último dia dos meses curtos", () => {
    expect(addMonthsISO("2027-01-31", 1)).toBe("2027-02-28");
    expect(addMonthsISO("2027-12-15", 1)).toBe("2028-01-15");
  });

  const person = (id: string, order: number, extra: Partial<Participant> = {}): Participant => ({
    id, full_name: id, category: "primo", scenario_id: null, is_payer: true, custom_total_cents: null,
    notes: null, sort_order: order, created_at: "2026-12-01T00:00:00Z", ...extra,
  });

  it("a soma dos valores de todos os participantes de um cenário fecha o orçamento", () => {
    const c3 = scenario("c3", 9);
    const participants = Array.from({ length: 9 }, (_, i) => person(`p${i}`, i));
    const fin = computeFinance({
      participants, payments: [], scenarios: [c3],
      settings: { official_scenario_id: "c3", first_due_date: "2027-01-10" },
      budgetTotalCents: TOTAL, today: "2026-12-15",
    });
    expect(fin.expectedCents).toBe(TOTAL);
    expect(sumCents(fin.plans.flatMap((p) => p.installments.map((i) => i.amountCents)))).toBe(TOTAL);
    expect(fin.warnings).toHaveLength(0);
    expect(fin.nextDueDate).toBe("2027-01-10");
  });

  it("registra pagamentos, calcula pendências e status", () => {
    const c2 = scenario("c2", 2);
    const participants = [person("a", 1), person("b", 2), person("c", 3, { is_payer: false })];
    const payments: Payment[] = [
      { id: "1", participant_id: "a", amount_cents: TOTAL / 2, paid_on: "2027-01-05", installment_number: null, notes: null, created_at: "" },
      { id: "2", participant_id: "b", amount_cents: 45425, paid_on: "2027-01-05", installment_number: 1, notes: null, created_at: "" },
    ];
    const fin = computeFinance({
      participants, payments, scenarios: [c2],
      settings: { official_scenario_id: "c2", first_due_date: "2027-01-10" },
      budgetTotalCents: TOTAL, today: "2027-03-01",
    });
    const [a, b, c] = fin.plans;
    expect(a.status).toBe("quitado");
    expect(a.pendingCents).toBe(0);
    expect(b.status).toBe("atrasado"); // parcela 2 venceu em 10/02
    expect(b.paidInstallments).toBe(1);
    expect(b.pendingCents).toBe(TOTAL / 2 - 45425);
    expect(c.status).toBe("nao_pagante");
    expect(fin.receivedCents).toBe(TOTAL / 2 + 45425);
    expect(fin.expectedCents - fin.receivedCents).toBe(fin.pendingCents);
  });

  it("avisa quando a quantidade de pagantes cadastrados difere do cenário", () => {
    const fin = computeFinance({
      participants: [person("a", 1)], payments: [], scenarios: [scenario("c1", 29)],
      settings: { official_scenario_id: "c1", first_due_date: null },
      budgetTotalCents: TOTAL, today: "2026-12-15",
    });
    expect(fin.warnings[0]).toMatchObject({ registeredPayers: 1, expectedPayers: 29 });
  });

  it("valor manual substitui o cálculo do cenário", () => {
    const fin = computeFinance({
      participants: [person("a", 1, { custom_total_cents: 50000 })], payments: [], scenarios: [scenario("c1", 29)],
      settings: { official_scenario_id: "c1", first_due_date: "2027-01-10" },
      budgetTotalCents: TOTAL, today: "2026-12-15",
    });
    expect(fin.plans[0].source).toBe("manual");
    expect(fin.plans[0].totalCents).toBe(50000);
    expect(sumCents(fin.plans[0].installments.map((i) => i.amountCents))).toBe(50000);
  });
});

describe("formatação e leitura de valores", () => {
  it("lê valores em vários formatos", () => {
    expect(parseBRLToCents("4.085,00")).toBe(408500);
    expect(parseBRLToCents("R$ 45,43")).toBe(4543);
    expect(parseBRLToCents("45,4")).toBe(4540);
    expect(parseBRLToCents("1234.56")).toBe(123456);
    expect(parseBRLToCents("5000")).toBe(500000);
    expect(parseBRLToCents("5.000")).toBe(500000);
    expect(parseBRLToCents("")).toBeNull();
    expect(() => parseBRLToCents("abc")).toThrow();
    expect(() => parseBRLToCents("1,234")).toThrow();
  });

  it("formata em reais", () => {
    expect(formatBRL(908500)).toBe("R$ 9.085,00");
    expect(centsToInput(4543)).toBe("45,43");
  });
});
