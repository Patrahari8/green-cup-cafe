import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { BellRing, ReceiptText, XCircle } from 'lucide-react';
import { useMenu } from '@/app/contexts';
import { cancelMyOrder, watchOrder } from '@/services/customerService';
import { ensureGuestSession } from '@/services/authService';
import { formatPaise } from '@/utils/money';
import { CUSTOMER_STATUS_TEXT } from '@/utils/orderStatus';
import { FullPageSpinner } from '@/components/Spinner';
import { EmptyState } from '@/components/EmptyState';
import { ConfirmButton } from '@/components/ConfirmButton';
import { PaymentBadge } from '@/components/StatusBadge';
import { StatusTimeline } from './StatusTimeline';
import type { Order } from '@/types/models';

export function OrderStatusPage() {
  const { orderId = '' } = useParams();
  const { lookup } = useMenu();
  const [order, setOrder] = useState<Order | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'missing' | 'error'>('loading');

  useEffect(() => {
    let unsubscribe: (() => void) | undefined;
    let cancelled = false;
    // The order is readable only by the anonymous session that placed it.
    ensureGuestSession()
      .then(() => {
        if (cancelled) return;
        unsubscribe = watchOrder(
          orderId,
          (next) => {
            setOrder(next);
            setState(next ? 'ready' : 'missing');
          },
          () => setState('missing'),
        );
      })
      .catch(() => setState('error'));
    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, [orderId]);

  if (state === 'loading') return <FullPageSpinner label="Loading your order" />;
  if (state !== 'ready' || !order)
    return (
      <EmptyState
        title="We can’t show this order"
        body="Orders are visible only on the phone that placed them. If you cleared your browser, please ask the counter."
        action={<Link to="/menu" className="btn-secondary">Back to menu</Link>}
      />
    );

  const failed = order.status === 'REJECTED' || order.status === 'CANCELLED';
  const lines = order.verifiedItems
    ? order.verifiedItems.map((l) => ({ key: l.itemId + l.options.map((o) => o.optionId).join(), quantity: l.quantity, name: l.name, options: l.options.map((o) => o.name), total: l.lineTotalPaise }))
    : order.items.map((l, i) => ({ key: `${l.itemId}-${i}`, quantity: l.quantity, name: lookup?.items.get(l.itemId)?.name ?? l.itemId, options: l.optionIds.map((id) => lookup?.options.get(id)?.name ?? ''), total: null }));

  return (
    <div className="px-4 pt-6">
      <div className="text-center">
        <p className="caps-title text-[11px] text-ink-faint">Order reference</p>
        <p className="mt-1 font-display text-[40px] font-semibold tracking-wide text-green-deep">{order.orderRef}</p>
        <p className="text-sm text-ink-soft">Table {order.tableNumber}{order.customerName && ` · ${order.customerName}`}</p>
      </div>

      <div className={`mt-6 rounded-2xl px-4 py-3 text-center font-semibold ${failed ? 'bg-danger-tint text-danger' : 'bg-green-tint text-green-deep'}`} role="status" aria-live="polite">
        {CUSTOMER_STATUS_TEXT[order.status]}
        {order.rejectReason && <span className="mt-1 block text-sm font-normal">Reason: {order.rejectReason}</span>}
      </div>

      {!failed && (
        <div className="card mt-5 p-5">
          <StatusTimeline order={order} />
        </div>
      )}

      <div className="card mt-5 p-4">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">Items</h2>
          {order.verifiedTotalPaise !== null && <PaymentBadge status={order.paymentStatus} />}
        </div>
        <ul className="mt-3 space-y-2 text-[15px]">
          {lines.map((line) => (
            <li key={line.key}>
              <div className="flex items-end">
                <span className="font-semibold tabular-nums text-green-deep">{line.quantity}×</span>
                <span className="ml-2">{line.name}</span>
                {line.total !== null && <><span className="leader" aria-hidden /><span className="tabular-nums">{formatPaise(line.total)}</span></>}
              </div>
              {line.options.filter(Boolean).length > 0 && <p className="pl-7 text-[13px] text-ink-soft">{line.options.join(', ')}</p>}
            </li>
          ))}
        </ul>
        {order.customerNote && <p className="mt-3 rounded-lg bg-paper-soft px-3 py-2 text-sm text-ink-soft">“{order.customerNote}”</p>}
        <div className="mt-4 border-t border-line/70 pt-3 text-[15px]">
          {order.verifiedTotalPaise !== null ? (
            <>
              {order.verifiedTaxPaise ? (
                <div className="flex justify-between text-ink-soft"><span>Tax</span><span>{formatPaise(order.verifiedTaxPaise)}</span></div>
              ) : null}
              <div className="flex justify-between font-semibold"><span>Bill total</span><span className="font-display text-lg">{formatPaise(order.verifiedTotalPaise)}</span></div>
              {order.paidPaise > 0 && <div className="flex justify-between text-ink-soft"><span>Paid</span><span>{formatPaise(order.paidPaise)}</span></div>}
            </>
          ) : (
            <p className="text-sm text-ink-faint">Your bill total appears once the counter accepts the order.</p>
          )}
        </div>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3">
        <Link to="/request-bill" className="btn-secondary"><ReceiptText className="size-4" /> Ask for bill</Link>
        <Link to="/request-help" className="btn-secondary"><BellRing className="size-4" /> Call staff</Link>
      </div>
      {order.status === 'PLACED' && (
        <ConfirmButton className="btn-ghost mt-3 w-full text-danger" confirmLabel="Tap again to cancel order" onConfirm={() => cancelMyOrder(order.id)}>
          <XCircle className="size-4" /> Cancel order
        </ConfirmButton>
      )}
      <Link to="/menu" className="btn-ghost mt-2 w-full">Order something else</Link>
    </div>
  );
}
