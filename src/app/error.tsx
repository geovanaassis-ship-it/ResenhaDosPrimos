"use client";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="card max-w-xl">
      <h1 className="text-2xl font-bold text-sage-dark">Não foi possível carregar esta página</h1>
      <p className="mt-2 text-ink-soft">
        Verifique a conexão com a internet e tente de novo. Se o problema continuar, avise a organização.
      </p>
      {error.digest ? <p className="mt-2 text-xs text-ink-soft">Código: {error.digest}</p> : null}
      <button type="button" onClick={reset} className="btn-primary mt-4">Tentar novamente</button>
    </div>
  );
}
