import { Link, useNavigate } from 'react-router';
import { ArrowLeft, Trash2 } from 'lucide-react';
import { useMenu } from '@/app/contexts';
import { useCartStore } from '@/store/cartStore';
import { useCanOrder } from '@/hooks/useCanOrder';
import { formatPaise } from '@/utils/money';
import { QuantityStepper } from '@/components/QuantityStepper';
import { EmptyState } from '@/components/EmptyState';
import { FullPageSpinner } from '@/components/Spinner';
import { VegMark } from '@/components/VegMark';
import { estimateCart } from './estimate';

export function CartPage() {
  const navigate = useNavigate();
  const { lookup, loading } = useMenu();
  const { lines, table, setQuantity, remove } = useCartStore();
  const canOrder = useCanOrder();

  if (loading) return <FullPageSpinner />;
  if (!canOrder)
    return <EmptyState title="Scan your table QR to order" body="Ordering works from the QR code on your table." action={<Link to="/menu" className="btn-secondary">Browse the menu</Link>} />;
  if (lines.length === 0 || !lookup)
    return (
      <EmptyState
        illustration="/images/illustrations/iced-coffee.webp"
        title="Your order is empty"
        body="Add something from the menu — a cold coffee, maybe?"
        action={<Link to="/menu" className="btn-primary">Browse the menu</Link>}
      />
    );

  const { priced, totalPaise } = estimateCart(lines, lookup);
  const unavailable = priced.filter(({ item }) => !item || !item.available);

  return (
    <div className="px-4 pt-4">
      <button type="button" onClick={() => navigate('/menu')} className="btn-ghost -ml-3 min-h-0 py-2 text-sm">
        <ArrowLeft className="size-4" /> Add more
      </button>
      <h1 className="mt-1 font-display text-[28px] font-semibold">Your order</h1>
      {table && <p className="text-sm text-ink-soft">{table.label}</p>}

      <ul className="card mt-5 divide-y divide-line/60">
        {priced.map(({ line, item, lineTotal }) => (
          <li key={line.key} className="flex gap-3 p-4">
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-2 font-display text-[16.5px] font-medium">
                {item?.isVegetarian && <VegMark size={12} />}
                {item?.name ?? 'Unknown item'}
              </p>
              {line.optionIds.length > 0 && (
                <p className="mt-0.5 text-[13px] text-ink-soft">
                  {line.optionIds.map((id) => lookup.options.get(id)?.name).filter(Boolean).join(', ')}
                </p>
              )}
              {(!item || !item.available) && <p className="mt-1 text-xs font-semibold text-danger">No longer available — please remove</p>}
              <div className="mt-3 flex items-center gap-3">
                <QuantityStepper size="sm" value={line.quantity} onChange={(q) => setQuantity(line.key, q)} label={item?.name ?? 'item'} />
                <button type="button" onClick={() => remove(line.key)} className="grid size-8 place-items-center rounded-full text-ink-faint hover:bg-danger-tint hover:text-danger" aria-label="Remove">
                  <Trash2 className="size-4" />
                </button>
              </div>
            </div>
            <span className="font-display text-[16.5px] font-semibold tabular-nums">{formatPaise(lineTotal)}</span>
          </li>
        ))}
      </ul>

      <div className="mt-5 flex items-baseline justify-between px-1">
        <span className="text-ink-soft">Estimated total</span>
        <span className="font-display text-2xl font-semibold tabular-nums">{formatPaise(totalPaise)}</span>
      </div>
      <p className="mt-1 px-1 text-xs leading-relaxed text-ink-faint">
        The counter confirms your final bill when they accept the order. You pay at the counter — cash, UPI or card.
      </p>

      <div className="fixed inset-x-0 bottom-0 z-40 mx-auto max-w-xl border-t border-line/70 bg-paper/95 px-4 pt-3 backdrop-blur safe-bottom">
        <button type="button" className="btn-primary w-full text-base" disabled={unavailable.length > 0} onClick={() => navigate('/checkout')}>
          Continue · {formatPaise(totalPaise)}
        </button>
      </div>
    </div>
  );
}
