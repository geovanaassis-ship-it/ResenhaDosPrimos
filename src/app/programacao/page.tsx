import type { Metadata } from "next";
import { DeleteButton } from "@/components/DeleteButton";
import { EntityForm } from "@/components/EntityForm";
import { Empty, MultiLine, PageHeader } from "@/components/ui";
import { isAdmin } from "@/lib/auth";
import { getDayNotes, getSchedule, getSettings } from "@/lib/data";
import { formatDayMonth, formatWeekday, tripDayOptions } from "@/lib/dates";

export const metadata: Metadata = { title: "Programação" };

export default async function ProgramacaoPage() {
  const [settings, items, notes, admin] = await Promise.all([getSettings(), getSchedule(), getDayNotes(), isAdmin()]);
  const days = tripDayOptions(settings.start_date, settings.end_date);
  const dayOptions = { day: days };

  return (
    <div>
      <PageHeader
        title="Programação"
        intro="O roteiro dos três dias. Horários e atividades podem mudar até a viagem."
        actions={admin ? <EntityForm entity="schedule_items" dynamicOptions={dayOptions} label="Adicionar atividade" /> : null}
      />
      <div className="grid gap-10">
        {days.map((d, idx) => {
          const dayItems = items.filter((i) => i.day === d.value);
          const note = notes.find((n) => n.day === d.value);
          return (
            <section key={d.value} aria-labelledby={`dia-${d.value}`}>
              <div className="mb-4 flex items-start gap-4">
                <div className="flex size-16 shrink-0 flex-col items-center justify-center rounded-2xl bg-sage-dark text-white">
                  <span className="font-display text-2xl font-extrabold leading-none">{d.value.slice(8)}</span>
                  <span className="text-xs">{formatDayMonth(d.value).split(" de ")[1]?.slice(0, 3)}</span>
                </div>
                <div className="min-w-0 flex-1">
                  <h2 id={`dia-${d.value}`} className="text-xl font-bold">
                    Dia {idx + 1}: {formatWeekday(d.value)}
                  </h2>
                  <p className="text-ink-soft">{note?.title ?? ""}</p>
                </div>
                {admin ? (
                  <div className="flex shrink-0">
                    <EntityForm entity="day_notes" id={d.value} values={{ day: d.value, title: note?.title ?? "" }} title="Título do dia" />
                    <EntityForm entity="schedule_items" values={{ day: d.value }} dynamicOptions={dayOptions} variant="inline" label="+ Atividade" />
                  </div>
                ) : null}
              </div>
              {dayItems.length === 0 ? (
                <Empty>Atividades a definir.</Empty>
              ) : (
                <ol className="relative ml-8 border-l-2 border-sage/40 pl-6">
                  {dayItems.map((i) => (
                    <li key={i.id} className="relative pb-5 last:pb-0">
                      <span aria-hidden className="absolute -left-[33px] top-1.5 size-4 rounded-full border-[3px] border-offwhite bg-sage-dark" />
                      <div className="card">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-sm font-semibold text-sage-dark">{i.time || "Horário a definir"}</p>
                            <h3 className="text-lg font-bold">{i.activity}</h3>
                          </div>
                          {admin ? (
                            <span className="-mr-2 flex shrink-0">
                              <EntityForm entity="schedule_items" id={i.id} values={i} dynamicOptions={dayOptions} />
                              <DeleteButton entity="schedule_items" id={i.id} what={`"${i.activity}"`} />
                            </span>
                          ) : null}
                        </div>
                        {i.description ? <MultiLine text={i.description} className="mt-1 text-ink" /> : null}
                        {i.responsible ? <p className="mt-2 text-sm"><span className="text-ink-soft">Responsável:</span> {i.responsible}</p> : null}
                        {i.notes ? <MultiLine text={i.notes} className="mt-1 text-sm italic text-ink-soft" /> : null}
                      </div>
                    </li>
                  ))}
                </ol>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
