export default function Loading() {
  return (
    <div className="animate-pulse space-y-4" aria-label="Carregando">
      <div className="h-9 w-2/3 rounded-xl bg-beige" />
      <div className="h-40 rounded-3xl bg-beige-soft" />
      <div className="grid grid-cols-2 gap-3">
        <div className="h-24 rounded-2xl bg-beige-soft" />
        <div className="h-24 rounded-2xl bg-beige-soft" />
      </div>
    </div>
  );
}
