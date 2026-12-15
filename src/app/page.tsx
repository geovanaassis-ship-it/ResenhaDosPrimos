import Link from "next/link";
import { CalendarClock, CircleCheck, HandCoins, MapPin, PiggyBank, Receipt, UsersRound } from "lucide-react";
import { Countdown } from "@/components/Countdown";
import { NAV_ITEMS } from "@/components/nav-items";
import { ProgressBar, Stat, MultiLine } from "@/components/ui";
import { loadFinance } from "@/lib/data";
import { budgetByKind } from "@/lib/finance";
import { formatBRL, percent } from "@/lib/money";
import { formatDateRange, formatDateShort, nowMs, tripStartInstant } from "@/lib/dates";

export default async function HomePage() {
  const f = await loadFinance();
  const s = f.settings;
  const chacara = budgetByKind(f.budget, "chacara");
  const comida = budgetByKind(f.budget, "alimentacao");
  const outros = f.budgetTotalCents - chacara - comida;
  const official = f.scenarios.find((x) => x.id === s.official_scenario_id);
  // Antes de definir o cenário/participantes, a meta é o orçamento total.
  const goal = f.expectedCents > 0 ? f.expectedCents : f.budgetTotalCents;
  const missing = Math.max(0, goal - f.receivedCents);
  const pct = percent(f.receivedCents, goal);

  return (
    <div className="space-y-8">
      <section className="relative overflow-hidden rounded-[1.75rem] bg-sage-dark px-6 py-7 text-white sm:px-9 sm:py-10">
        <svg aria-hidden viewBox="0 0 200 200" className="pointer-events-none absolute -right-10 -top-6 h-64 w-64 text-sage opacity-40 sm:h-80 sm:w-80">
          <path fill="currentColor" d="M100 10c30 40 60 60 60 100a60 60 0 0 1-120 0c0-40 30-60 60-100Z" />
          <path stroke="#435B47" strokeWidth="4" fill="none" d="M100 60v120M100 110l-25-20M100 135l28-24" />
        </svg>
        <div className="relative">
          <p className="text-lg font-semibold text-sage-light">
            {formatDateRange(s.start_date, s.end_date)}
          </p>
          <div className="mt-4">
            <Countdown targetISO={tripStartInstant(s.start_date).toISOString()} serverNow={nowMs()} />
          </div>
          <p className="mt-6 flex items-center gap-2 text-white/85">
            <MapPin size={18} /> {s.location_label || "Local a definir"}
          </p>
        </div>
      </section>

      {s.welcome_message ? <MultiLine text={s.welcome_message} className="card-soft text-ink" /> : null}

      <section aria-labelledby="resumo">
        <h2 id="resumo" className="mb-3 text-xl font-bold">Resumo da arrecadação</h2>
        <div className="card mb-3">
          <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
            <p className="text-ink-soft">
              <span className="font-display text-2xl font-bold text-sage-dark tabular-nums">{formatBRL(f.receivedCents)}</span>{" "}
              arrecadados de {formatBRL(goal)}
            </p>
            <p className="font-semibold text-sage-dark">{pct.toLocaleString("pt-BR")}%</p>
          </div>
          <ProgressBar value={pct} label="Percentual arrecadado" />
          <p className="mt-3 text-sm text-ink-soft">
            {official ? <>Divisão oficial: <strong className="text-ink">{official.name}</strong>.</> : "A forma de divisão oficial ainda não foi escolhida."}
          </p>
        </div>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
          <Stat icon={PiggyBank} label="Orçamento total" value={formatBRL(f.budgetTotalCents)}
            hint={`Chácara ${formatBRL(chacara)} + alimentação ${formatBRL(comida)}${outros > 0 ? ` + outros ${formatBRL(outros)}` : ""}`} />
          <Stat icon={HandCoins} label="Já arrecadado" value={formatBRL(f.receivedCents)} tone="green" />
          <Stat icon={Receipt} label="Falta arrecadar" value={formatBRL(missing)} />
          <Stat icon={CircleCheck} label="Parcelas pagas" value={f.paidInstallments}
            hint={f.overdueInstallments > 0 ? `${f.overdueInstallments} em atraso` : undefined} />
          <Stat icon={CalendarClock} label="Próximo pagamento" value={f.nextDueDate ? formatDateShort(f.nextDueDate) : "A definir"} />
          <Stat icon={UsersRound} label="Participantes" value={`${f.participants.length}`}
            hint={`cadastrados de ${s.expected_participants} previstos`} />
        </div>
      </section>

      <section aria-labelledby="atalhos">
        <h2 id="atalhos" className="mb-3 text-xl font-bold">Ir para</h2>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {NAV_ITEMS.filter((i) => i.href !== "/").map(({ href, label, icon: Icon }) => (
            <li key={href}>
              <Link href={href} className="flex min-h-24 flex-col justify-between gap-3 rounded-2xl bg-beige-soft p-4 font-semibold text-ink transition-colors hover:bg-sage-light">
                <Icon size={24} className="text-sage-dark" />
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
