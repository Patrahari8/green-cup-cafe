import { Check } from 'lucide-react';
import type { Order } from '@/types/models';
import { STATUS_FLOW, STATUS_LABEL } from '@/utils/orderStatus';
import { formatTime } from '@/utils/time';

export function StatusTimeline({ order }: { order: Order }) {
  // Legacy PREPARING orders sit on the "Confirmed" step.
  const currentIndex = STATUS_FLOW.indexOf(order.status === 'PREPARING' ? 'ACCEPTED' : order.status);
  const times = [order.createdAt, order.acceptedAt, order.readyAt, order.servedAt];

  return (
    <ol className="relative space-y-0" aria-label="Order progress">
      {STATUS_FLOW.map((status, index) => {
        const done = index < currentIndex || order.status === 'SERVED';
        const current = index === currentIndex && order.status !== 'SERVED';
        return (
          <li key={status} className="relative flex gap-4 pb-6 last:pb-0" aria-current={current ? 'step' : undefined}>
            {index < STATUS_FLOW.length - 1 && (
              <span className={`absolute left-[15px] top-8 h-[calc(100%-2rem)] w-0.5 ${done ? 'bg-green' : 'bg-line'}`} aria-hidden />
            )}
            <span
              className={`relative z-10 grid size-8 shrink-0 place-items-center rounded-full border-2 ${
                done ? 'border-green bg-green text-white' : current ? 'border-green bg-card' : 'border-line bg-card'
              }`}
            >
              {done ? <Check className="size-4" strokeWidth={3} /> : current ? <span className="size-2.5 animate-pulse rounded-full bg-green" /> : null}
            </span>
            <div className="pt-1">
              <p className={`font-semibold ${done || current ? 'text-ink' : 'text-ink-faint'}`}>{STATUS_LABEL[status]}</p>
              {(done || current) && times[index] && <p className="text-xs text-ink-faint">{formatTime(times[index])}</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
