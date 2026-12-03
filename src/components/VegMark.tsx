/** Indian veg symbol (green square + dot), as printed on every menu page. */
export function VegMark({ size = 14, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" className={`shrink-0 ${className}`} role="img" aria-label="Vegetarian">
      <rect x="1" y="1" width="14" height="14" rx="2" fill="none" stroke="var(--color-veg)" strokeWidth="1.6" />
      <circle cx="8" cy="8" r="3.6" fill="var(--color-veg)" />
    </svg>
  );
}
