/** Datas no formato ISO "AAAA-MM-DD", sempre no fuso de Brasília. */

export const TIME_ZONE = "America/Sao_Paulo";

export function todayISO(now: Date = new Date()): string {
  // en-CA formata como AAAA-MM-DD
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

/** Soma meses mantendo o dia; se o mês não tiver o dia (ex.: 31), usa o último dia do mês. */
export function addMonthsISO(iso: string, months: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  const totalMonths = (m - 1) + months;
  const year = y + Math.floor(totalMonths / 12);
  const month = ((totalMonths % 12) + 12) % 12; // 0-11
  const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const day = Math.min(d, lastDay);
  return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

/** Lista de dias entre duas datas (inclusive). */
export function daysBetween(startISO: string, endISO: string): string[] {
  const out: string[] = [];
  const start = new Date(`${startISO}T12:00:00Z`);
  const end = new Date(`${endISO}T12:00:00Z`);
  for (let t = start.getTime(); t <= end.getTime() && out.length < 31; t += 86_400_000) {
    out.push(new Date(t).toISOString().slice(0, 10));
  }
  return out;
}

const longFmt = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const shortFmt = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "UTC" });
const weekdayFmt = new Intl.DateTimeFormat("pt-BR", { weekday: "long", timeZone: "UTC" });
const dayMonthFmt = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "long", timeZone: "UTC" });

function asDate(iso: string) {
  return new Date(`${iso.slice(0, 10)}T12:00:00Z`);
}

export const formatDateLong = (iso: string | null | undefined) => (iso ? longFmt.format(asDate(iso)) : "—");
export const formatDateShort = (iso: string | null | undefined) => (iso ? shortFmt.format(asDate(iso)) : "—");
export const formatWeekday = (iso: string) => {
  const w = weekdayFmt.format(asDate(iso));
  return w.charAt(0).toUpperCase() + w.slice(1);
};
export const formatDayMonth = (iso: string) => dayMonthFmt.format(asDate(iso));

export function formatDateTime(ts: string): string {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: TIME_ZONE,
  }).format(new Date(ts));
}

/** Data/hora de início da viagem (00:00 em Brasília, UTC-3). */
export function tripStartInstant(startISO: string): Date {
  return new Date(`${startISO}T00:00:00-03:00`);
}

/** "13 a 15 de novembro de 2027" / "30 de novembro a 2 de dezembro de 2027". */
export function formatDateRange(startISO: string, endISO: string): string {
  const [sy, sm, sd] = startISO.split("-").map(Number);
  const [ey, em] = endISO.split("-").map(Number);
  if (sy === ey && sm === em) return `${sd} a ${formatDateLong(endISO)}`;
  if (sy === ey) return `${formatDayMonth(startISO)} a ${formatDateLong(endISO)}`;
  return `${formatDateLong(startISO)} a ${formatDateLong(endISO)}`;
}

/** Opções de dias da viagem para formulários. */
export function tripDayOptions(startISO: string, endISO: string) {
  return daysBetween(startISO, endISO).map((d) => ({ value: d, label: `${formatWeekday(d)}, ${formatDayMonth(d)}` }));
}

/** Instante atual em milissegundos (usado no servidor para o valor inicial do contador). */
export function nowMs(): number {
  return new Date().getTime();
}
