import Link from "next/link";

export default function NotFound() {
  return (
    <div className="card max-w-xl">
      <h1 className="text-2xl font-bold text-sage-dark">Página não encontrada</h1>
      <p className="mt-2 text-ink-soft">O endereço pode ter mudado.</p>
      <Link href="/" className="btn-primary mt-4">Voltar ao início</Link>
    </div>
  );
}
