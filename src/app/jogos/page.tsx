import type { Metadata } from "next";
import { Clock, Package, User } from "lucide-react";
import { DeleteButton } from "@/components/DeleteButton";
import { EntityForm } from "@/components/EntityForm";
import { Empty, MultiLine, PageHeader } from "@/components/ui";
import { isAdmin } from "@/lib/auth";
import { getGames } from "@/lib/data";

export const metadata: Metadata = { title: "Jogos e brincadeiras" };

export default async function JogosPage() {
  const [games, admin] = await Promise.all([getGames(), isAdmin()]);
  return (
    <div>
      <PageHeader
        title="Jogos e brincadeiras"
        intro="Ideias para reunir todas as idades. Tem sugestão? Fale com a organização."
        actions={admin ? <EntityForm entity="games" label="Adicionar brincadeira" /> : null}
      />
      {games.length === 0 ? (
        <Empty>As brincadeiras ainda vão ser escolhidas.</Empty>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {games.map((g) => (
            <li key={g.id} className="card">
              <div className="flex items-start justify-between gap-2">
                <h2 className="text-lg font-bold">{g.name}</h2>
                {admin ? (
                  <span className="-mr-2 -mt-1 flex shrink-0">
                    <EntityForm entity="games" id={g.id} values={g} />
                    <DeleteButton entity="games" id={g.id} what={`"${g.name}"`} />
                  </span>
                ) : null}
              </div>
              {g.description ? <MultiLine text={g.description} className="mt-1 text-ink" /> : null}
              <dl className="mt-3 grid gap-1.5 text-sm">
                {g.materials ? <div className="flex gap-2"><dt><Package size={16} className="mt-0.5 text-sage" aria-label="Materiais" /></dt><dd className="whitespace-pre-line text-ink-soft">{g.materials}</dd></div> : null}
                {g.responsible ? <div className="flex gap-2"><dt><User size={16} className="mt-0.5 text-sage" aria-label="Responsável" /></dt><dd className="text-ink-soft">{g.responsible}</dd></div> : null}
                {g.planned_time ? <div className="flex gap-2"><dt><Clock size={16} className="mt-0.5 text-sage" aria-label="Horário previsto" /></dt><dd className="text-ink-soft">{g.planned_time}</dd></div> : null}
              </dl>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
