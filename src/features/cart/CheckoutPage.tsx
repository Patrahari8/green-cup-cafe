import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { useMenu, useSettings } from '@/app/contexts';
import { useCartStore } from '@/store/cartStore';
import { placeOrder } from '@/services/customerService';
import { formatPaise } from '@/utils/money';
import { EmptyState } from '@/components/EmptyState';
import { FullPageSpinner } from '@/components/Spinner';
import { estimateCart } from './estimate';

export function CheckoutPage() {
  const navigate = useNavigate();
  const { lookup, loading } = useMenu();
  const settings = useSettings();
  const { lines, table, customerName, customerNote, setCustomerName, setCustomerNote, beginCheckout, completeCheckout } = useCartStore();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (loading) return <FullPageSpinner />;
  if (!table || lines.length === 0 || !lookup)
    return <EmptyState title="Nothing to check out" action={<Link to="/menu" className="btn-primary">Back to menu</Link>} />;

  const { priced, totalPaise } = estimateCart(lines, lookup);
  const nameValid = customerName.trim().length >= 2;

  const submit = async () => {
    if (submitting) return; // guards double taps before React re-renders
    setSubmitting(true);
    setError(null);
    const pending = beginCheckout();
    try {
      const orderId = await placeOrder({
        orderId: pending.orderId,
        orderRef: pending.orderRef,
        table,
        customerName,
        customerNote,
        items: lines.map(({ itemId, quantity, optionIds }) => ({ itemId, quantity, optionIds })),
      });
      completeCheckout();
      navigate(`/order/${orderId}`, { replace: true });
    } catch (failure) {
      // pendingCheckout is kept, so "Try again" re-sends the SAME order id.
      setError(
        navigator.onLine
          ? 'We couldn’t place your order. Please try again, or ask the counter.'
          : 'You’re offline. Reconnect and tap “Place order” again — you won’t be charged twice.',
      );
      console.error(failure);
      setSubmitting(false);
    }
  };

  return (
    <div className="px-4 pt-4">
      <button type="button" onClick={() => navigate('/cart')} className="btn-ghost -ml-3 min-h-0 py-2 text-sm">
        <ArrowLeft className="size-4" /> Back
      </button>
      <h1 className="mt-1 font-display text-[28px] font-semibold">Confirm order</h1>
      <p className="text-sm text-ink-soft">Pay at the counter · we’ll call your name</p>

      <div className="card mt-5 p-4">
        <ul className="space-y-2 text-[15px]">
          {priced.map(({ line, item, lineTotal }) => (
            <li key={line.key} className="flex items-end">
              <span className="font-semibold tabular-nums text-green-deep">{line.quantity}×</span>
              <span className="ml-2">{item?.name}</span>
              <span className="leader" aria-hidden />
              <span className="tabular-nums">{formatPaise(lineTotal)}</span>
            </li>
          ))}
        </ul>
        <div className="mt-4 flex items-baseline justify-between border-t border-line/70 pt-3">
          <span className="font-semibold">Estimated total</span>
          <span className="font-display text-xl font-semibold tabular-nums">{formatPaise(totalPaise)}</span>
        </div>
      </div>

      <div className="mt-6 space-y-4">
        <div>
          <label htmlFor="name" className="label">Your name <span className="text-danger">*</span></label>
          <input id="name" className="field" maxLength={40} autoComplete="given-name" required aria-describedby="name-help" value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder="We’ll call this name when it’s ready" />
          <p id="name-help" className="mt-1 text-xs text-ink-faint">Required — the counter calls out your name and order number.</p>
        </div>
        <div>
          <label htmlFor="note" className="label">Note for the kitchen <span className="text-ink-faint">(optional)</span></label>
          <textarea id="note" className="field min-h-24 resize-none" maxLength={300} value={customerNote} onChange={(e) => setCustomerNote(e.target.value)} placeholder="Less spicy, no onion, extra hot…" />
        </div>
      </div>

      {error && <p role="alert" className="mt-4 rounded-xl bg-danger-tint px-3 py-2.5 text-sm text-danger">{error}</p>}
      {!settings.acceptingOrders && <p className="mt-4 rounded-xl bg-amber-tint px-3 py-2.5 text-sm text-amber">We’re not taking orders right now.</p>}

      <div className="fixed inset-x-0 bottom-0 z-40 mx-auto max-w-xl border-t border-line/70 bg-paper/95 px-4 pt-3 backdrop-blur safe-bottom">
        <button type="button" className="btn-primary w-full text-base" onClick={submit} disabled={submitting || !settings.acceptingOrders || !nameValid}>
          {submitting ? <><Loader2 className="size-5 animate-spin" /> Placing order…</> : !nameValid ? 'Add your name to continue' : error ? 'Try again' : 'Place order'}
        </button>
      </div>
    </div>
  );
}
