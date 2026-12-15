import type { Metadata } from "next";
import { DeleteButton } from "@/components/DeleteButton";
import { EntityForm } from "@/components/EntityForm";
import { Chip, Empty, MultiLine, PageHeader, Stat } from "@/components/ui";
import { isAdmin } from "@/lib/auth";
import { getTasks } from "@/lib/data";
import { TASK_STATUS } from "@/lib/entities";
import { formatDateShort } from "@/lib/dates";

export const metadata: Metadata = { title: "Divisão de tarefas" };

const TONE = { pendente: "warn", andamento: "green", concluida: "solid" } as const;

export default async function TarefasPage() {
  const [tasks, admin] = await Promise.all([getTasks(), isAdmin()]);
  const statusLabel = Object.fromEntries(TASK_STATUS.map((s) => [s.value, s.label]));
  const categories = [...new Set(tasks.map((t) => t.category || "Outras"))];
  const count = (s: string) => tasks.filter((t) => t.status === s).length;

  return (
    <div>
      <PageHeader
        title="Divisão de tarefas"
        intro="Quem cuida do quê para tudo dar certo."
        actions={admin ? <EntityForm entity="tasks" values={{ status: "pendente" }} label="Adicionar tarefa" /> : null}
      />
      <div className="mb-6 grid grid-cols-3 gap-3">
        <Stat label="Pendentes" value={count("pendente")} />
        <Stat label="Em andamento" value={count("andamento")} />
        <Stat label="Concluídas" value={count("concluida")} tone="green" />
      </div>
      {tasks.length === 0 ? (
        <Empty>Nenhuma tarefa cadastrada ainda.</Empty>
      ) : (
        <div className="grid gap-6">
          {categories.map((cat) => (
            <section key={cat}>
              <h2 className="mb-2 text-lg font-bold">{cat}</h2>
              <ul className="grid gap-2 sm:grid-cols-2">
                {tasks.filter((t) => (t.category || "Outras") === cat).map((t) => (
                  <li key={t.id} className="card flex items-start gap-3 py-3">
                    <div className="min-w-0 flex-1">
                      <p className={`font-semibold ${t.status === "concluida" ? "text-ink-soft line-through decoration-sage" : ""}`}>{t.title}</p>
                      <p className="mt-0.5 text-sm text-ink-soft">
                        {t.responsible ? <>Com <strong className="text-ink">{t.responsible}</strong></> : "Responsável a definir"}
                        {t.day ? `, ${formatDateShort(t.day)}` : ""}
                      </p>
                      {t.notes ? <MultiLine text={t.notes} className="mt-1 text-sm text-ink-soft" /> : null}
                    </div>
                    <Chip tone={TONE[t.status]}>{statusLabel[t.status]}</Chip>
                    {admin ? (
                      <span className="-my-1 flex shrink-0">
                        <EntityForm entity="tasks" id={t.id} values={t} />
                        <DeleteButton entity="tasks" id={t.id} what={`"${t.title}"`} />
                      </span>
                    ) : null}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
