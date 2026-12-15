import { formatBRL } from "@/lib/money";

export type MonthBar = { key: string; label: string; expected: number; received: number };

/** Barras mensais: previsto (claro) x recebido (escuro). Um único eixo, valores em R$. */
export function MonthlyChart({ data }: { data: MonthBar[] }) {
  const max = Math.max(1, ...data.flatMap((d) => [d.expected, d.received]));
  return (
    <figure>
      <div className="mb-3 flex flex-wrap gap-4 text-sm text-ink-soft">
        <span className="inline-flex items-center gap-2"><span className="size-3 rounded-sm border border-sage bg-sage-light" />Previsto no mês</span>
        <span className="inline-flex items-center gap-2"><span className="size-3 rounded-sm bg-sage-dark" />Recebido no mês</span>
      </div>
      <div className="overflow-x-auto pb-1">
        <div className="flex min-w-full gap-1.5">
          {data.map((d) => (
            <div key={d.key} className="flex min-w-11 flex-1 flex-col items-center">
              <div className="flex h-44 w-full items-end justify-center gap-[2px] border-b border-line">
                <div
                  className="w-[18px] rounded-t-[4px] border border-b-0 border-sage bg-sage-light"
                  style={{ height: `${(d.expected / max) * 100}%` }}
                  title={`${d.label}: previsto ${formatBRL(d.expected)}`}
                />
                <div
                  className="w-[18px] rounded-t-[4px] bg-sage-dark"
                  style={{ height: `${(d.received / max) * 100}%` }}
                  title={`${d.label}: recebido ${formatBRL(d.received)}`}
                />
              </div>
              <span className="pt-1.5 text-xs whitespace-nowrap text-ink-soft">{d.label}</span>
            </div>
          ))}
        </div>
      </div>
      <figcaption className="sr-only">Valores previstos e recebidos por mês.</figcaption>
      <details className="mt-3 text-sm">
        <summary className="cursor-pointer text-sage-dark">Ver valores em tabela</summary>
        <table className="mt-2 w-full max-w-md text-left tabular-nums">
          <thead><tr className="text-ink-soft"><th className="py-1 font-medium">Mês</th><th className="py-1 text-right font-medium">Previsto</th><th className="py-1 text-right font-medium">Recebido</th></tr></thead>
          <tbody>
            {data.map((d) => (
              <tr key={d.key} className="border-t border-line"><td className="py-1">{d.label}</td><td className="py-1 text-right">{formatBRL(d.expected)}</td><td className="py-1 text-right">{formatBRL(d.received)}</td></tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}

/** Barras horizontais simples com rótulo e quantidade. */
export function CountBars({ rows }: { rows: { label: string; count: number }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.count));
  return (
    <ul className="grid gap-2.5">
      {rows.map((r) => (
        <li key={r.label} className="grid grid-cols-[8.5rem_1fr_2rem] items-center gap-3 text-sm">
          <span className="text-ink">{r.label}</span>
          <span className="h-3 rounded-full bg-sage-light">
            <span className="block h-full rounded-full bg-sage" style={{ width: `${(r.count / max) * 100}%` }} />
          </span>
          <span className="text-right font-semibold tabular-nums">{r.count}</span>
        </li>
      ))}
    </ul>
  );
}
