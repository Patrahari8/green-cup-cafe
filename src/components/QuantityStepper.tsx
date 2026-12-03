import { Minus, Plus } from 'lucide-react';

interface QuantityStepperProps {
  value: number;
  onChange: (value: number) => void;
  max?: number;
  min?: number;
  size?: 'sm' | 'md';
  label: string;
}

export function QuantityStepper({ value, onChange, max = 20, min = 0, size = 'md', label }: QuantityStepperProps) {
  const button = size === 'sm' ? 'size-8' : 'size-10';
  return (
    <div className="inline-flex items-center rounded-full border border-green/30 bg-green-tint/60" role="group" aria-label={label}>
      <button
        type="button"
        className={`${button} grid place-items-center rounded-full text-green-deep hover:bg-green/10 disabled:opacity-40`}
        onClick={() => onChange(value - 1)}
        disabled={value <= min}
        aria-label={`Decrease ${label}`}
      >
        <Minus className="size-4" strokeWidth={2.5} />
      </button>
      <span className="min-w-7 text-center text-[15px] font-bold tabular-nums text-green-deep" aria-live="polite">
        {value}
      </span>
      <button
        type="button"
        className={`${button} grid place-items-center rounded-full text-green-deep hover:bg-green/10 disabled:opacity-40`}
        onClick={() => onChange(value + 1)}
        disabled={value >= max}
        aria-label={`Increase ${label}`}
      >
        <Plus className="size-4" strokeWidth={2.5} />
      </button>
    </div>
  );
}
