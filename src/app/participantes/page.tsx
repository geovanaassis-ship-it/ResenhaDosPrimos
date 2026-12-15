import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { DeleteButton } from "@/components/DeleteButton";
import { EntityForm } from "@/components/EntityForm";
import { ParticipantStatusChip } from "@/components/StatusChip";
import { Chip, Empty, PageHeader, Stat } from "@/components/ui";
import { isAdmin } from "@/lib/auth";
import { loadFinance } from "@/lib/data";
import { PARTICIPANT_CATEGORIES } from "@/lib/entities";
import { formatBRL } from "@/lib/money";

export const metadata: Metadata = { title: "Participantes" };

export default async function ParticipantesPage() {
  const [f, admin] = await Promise.all([loadFinance(), isAdmin()]);
  const catLabel = Object.fromEntries(PARTICIPANT_CATEGORIES.map((c) => [c.value, c.label]));
  const scenarioOptions = f.scenarios.map((s) => ({ value: s.id, label: s.name }));
  const count = (cat: string) => f.participants.filter((p) => p.category === cat).length;
  const payers = f.participants.filter((p) => p.is_payer).length;

  return (
    <div>
      <PageHeader
        title="Participantes"
        intro={`${f.participants.length} cadastrados de ${f.settings.expected_participants} previstos. Toque em um nome para ver as parcelas.`}
        actions={admin ? <EntityForm entity="participants" dynamicOptions={{ scenario_id: scenarioOptions }} values={{ category: "primo", is_payer: true }} /> : null}
      />

      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Primos" value={count("primo")} />
        <Stat label="Agregados" value={count("agregado")} />
        <Stat label="Outros" value={count("outra")} />
        <Stat label="Pagantes" value={payers} />
      </div>

      {f.plans.length === 0 ? (
        <Empty>{admin ? "Cadastre o primeiro participante no botão acima." : "A lista de participantes será publicada em breve."}</Empty>
      ) : (
        <ul className="grid gap-2 sm:grid-cols-2">
          {f.plans.map(({ participant: p, scenario, totalCents, status, source }) => (
            <li key={p.id} className="card flex items-center gap-3 py-3">
              <Link href={`/participantes/${p.id}`} className="flex min-w-0 flex-1 items-center gap-3">
                <span aria-hidden className="flex size-11 shrink-0 items-center justify-center rounded-full bg-sage-light font-display font-bold text-sage-dark">
                  {p.full_name.trim().split(/\s+/).slice(0, 2).map((n) => n[0]).join("").toUpperCase()}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{p.full_name}</span>
                  <span className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-ink-soft">
                    <Chip>{catLabel[p.category]}</Chip>
                    {p.is_payer || source === "manual" ? <span className="tabular-nums">{formatBRL(totalCents)}</span> : null}
                    {scenario && p.is_payer ? <span>{scenario.name}</span> : null}
                  </span>
                </span>
                <ParticipantStatusChip status={status} />
                <ChevronRight size={18} className="shrink-0 text-ink-soft" />
              </Link>
              {admin ? (
                <div className="flex shrink-0">
                  <EntityForm entity="participants" id={p.id} values={p} dynamicOptions={{ scenario_id: scenarioOptions }} />
                  <DeleteButton entity="participants" id={p.id} what={`${p.full_name} e todo o histórico de pagamentos`} />
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      )}
      <p className="mt-6 text-sm text-ink-soft">
        Regras de pagamento para crianças ainda serão definidas. Quem não paga fica marcado como “Não pagante”.
      </p>
    </div>
  );
}
