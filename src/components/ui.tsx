import type { LucideIcon } from "lucide-react";

export function PageHeader({ title, intro, actions }: { title: string; intro?: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <header className="mb-6 flex flex-col gap-4 sm:mb-8 sm:flex-row sm:items-end sm:justify-between">
      <div className="max-w-2xl">
        <h1 className="text-3xl font-extrabold text-sage-dark sm:text-4xl">{title}</h1>
        {intro ? <p className="mt-2 text-ink-soft">{intro}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </header>
  );
}

export function SectionTitle({ children, actions, id }: { children: React.ReactNode; actions?: React.ReactNode; id?: string }) {
  return (
    <div className="mb-3 mt-10 flex flex-wrap items-center justify-between gap-3 first:mt-0" id={id}>
      <h2 className="text-xl font-bold text-ink sm:text-2xl">{children}</h2>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}

export function Stat({
  label, value, hint, icon: Icon, tone = "default",
}: { label: string; value: React.ReactNode; hint?: React.ReactNode; icon?: LucideIcon; tone?: "default" | "green" | "alert" }) {
  const toneClass = tone === "green" ? "text-sage-dark" : tone === "alert" ? "text-alert" : "text-ink";
  return (
    <div className="card flex flex-col gap-1">
      <p className="flex items-center gap-2 text-sm font-medium text-ink-soft">
        {Icon ? <Icon size={16} className="text-sage" /> : null}
        {label}
      </p>
      <p className={`font-display text-2xl font-bold tabular-nums sm:text-[1.7rem] ${toneClass}`}>{value}</p>
      {hint ? <p className="text-xs text-ink-soft">{hint}</p> : null}
    </div>
  );
}

export function ProgressBar({ value, label }: { value: number; label?: string }) {
  const v = Math.max(0, Math.min(100, value));
  return (
    <div>
      <div
        className="h-3 overflow-hidden rounded-full bg-sage-light"
        role="progressbar"
        aria-valuenow={Math.round(v)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label}
      >
        <div className="h-full rounded-full bg-sage-dark transition-[width]" style={{ width: `${v}%` }} />
      </div>
    </div>
  );
}

export function Empty({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-sage/50 bg-white/60 px-5 py-8 text-center text-ink-soft">
      <p>{children}</p>
      {action ? <div className="mt-4 flex justify-center">{action}</div> : null}
    </div>
  );
}

const CHIP_TONES = {
  green: "bg-sage-light text-sage-dark",
  solid: "bg-sage-dark text-white",
  alert: "bg-alert-soft text-alert",
  warn: "bg-warn-soft text-warn",
  neutral: "bg-beige text-ink",
} as const;

export function Chip({ tone = "neutral", children }: { tone?: keyof typeof CHIP_TONES; children: React.ReactNode }) {
  return <span className={`chip ${CHIP_TONES[tone]}`}>{children}</span>;
}

export function AdminHint({ children }: { children: React.ReactNode }) {
  return <p className="mb-4 rounded-xl bg-sage-light px-3 py-2 text-sm text-sage-dark">{children}</p>;
}

/** Texto com quebras de linha preservadas. */
export function MultiLine({ text, className }: { text: string | null | undefined; className?: string }) {
  if (!text) return null;
  return <p className={`whitespace-pre-line ${className ?? ""}`}>{text}</p>;
}
