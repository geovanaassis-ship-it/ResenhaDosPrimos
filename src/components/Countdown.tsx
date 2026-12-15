"use client";

import { useEffect, useState } from "react";

function parts(target: number, now: number) {
  const diff = Math.max(0, target - now);
  return {
    done: diff === 0,
    days: Math.floor(diff / 86_400_000),
    hours: Math.floor((diff / 3_600_000) % 24),
    minutes: Math.floor((diff / 60_000) % 60),
  };
}

/** Contador regressivo. O valor inicial vem do servidor para não "piscar" ao carregar. */
export function Countdown({ targetISO, serverNow }: { targetISO: string; serverNow: number }) {
  const target = new Date(targetISO).getTime();
  const [now, setNow] = useState(serverNow);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const t = setInterval(tick, 30_000);
    return () => {
      clearTimeout(first);
      clearInterval(t);
    };
  }, []);
  const p = parts(target, now);

  if (p.done) return <p className="font-display text-4xl font-extrabold">A resenha começou!</p>;
  return (
    <div aria-live="polite">
      <p className="font-display text-[clamp(4.5rem,22vw,8.5rem)] font-extrabold leading-[0.85] tracking-tight">
        {p.days}
      </p>
      <p className="mt-2 text-lg font-medium text-white/85">
        {p.days === 1 ? "dia" : "dias"}, {p.hours}h e {p.minutes}min para a gente se encontrar
      </p>
    </div>
  );
}
