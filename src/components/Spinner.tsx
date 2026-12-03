export function Spinner({ label = 'Loading', className = '' }: { label?: string; className?: string }) {
  return (
    <span role="status" className={`inline-flex items-center gap-2 text-ink-soft ${className}`}>
      <span className="size-5 animate-spin rounded-full border-2 border-green/25 border-t-green" aria-hidden />
      <span className="text-sm">{label}…</span>
    </span>
  );
}

export function FullPageSpinner({ label }: { label?: string }) {
  return (
    <div className="grid min-h-[60dvh] place-items-center">
      <Spinner label={label} />
    </div>
  );
}
