import { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Loader2 } from 'lucide-react';
import { useMenu, useSession, useSettings, taxRate } from '@/app/contexts';
import { Modal } from '@/components/Modal';
import { ConfirmButton } from '@/components/ConfirmButton';
import { OrderStatusBadge, PaymentBadge } from '@/components/StatusBadge';
import { useToast } from '@/store/toastStore';
import {
  acceptOrder,
  cancelOrder,
  markPreparing,
  markReady,
  markServed,
  recordPayment,
  refundOrder,
  rejectOrder,
} from '@/services/staffService';
import { verifyOrderLines } from '@/utils/pricing';
import { canTransition } from '@/utils/orderStatus';
import { formatPaise, rupeesToPaise } from '@/utils/money';
import { formatTime } from '@/utils/time';
import { PAYMENT_METHODS, type Order, type PaymentMethod } from '@/types/models';

const REJECT_REASONS = ['Item not available', 'Kitchen closed', 'Duplicate order', 'Customer left'];

export function OrderDetailModal({ order, onClose }: { order: Order; onClose: () => void }) {
  const { staff } = useSession();
  const { lookup } = useMenu();
  const settings = useSettings();
  const showToast = useToast((s) => s.show);
  const [busy, setBusy] = useState(false);
  const [reason, setReason] = useState('');
  const role = staff?.role ?? 'RECEPTION';
  const uid = staff?.uid ?? '';

  const verification = useMemo(
    () => (lookup ? verifyOrderLines(order.items, lookup, taxRate(settings)) : null),
    [order.items, lookup, settings],
  );

  const run = async (action: () => Promise<void>, message: string) => {
    setBusy(true);
    try {
      await action();
      showToast(message);
    } catch (failure) {
      console.error(failure);
      showToast('That didn’t go through — the order may have changed. Try again.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const outstanding = order.verifiedTotalPaise !== null ? Math.max(0, order.verifiedTotalPaise - order.paidPaise) : 0;

  return (
    <Modal open title={`${order.orderRef} · Table ${order.tableNumber}`} onClose={onClose} wide>
      <div className="flex flex-wrap items-center gap-2 text-sm text-ink-soft">
        <OrderStatusBadge status={order.status} />
        {order.verifiedTotalPaise !== null && <PaymentBadge status={order.paymentStatus} />}
        <span>Placed {formatTime(order.createdAt)}</span>
        {order.customerName && <span>· {order.customerName}</span>}
      </div>
      {order.customerNote && <p className="mt-3 rounded-xl bg-amber-tint px-3 py-2 text-sm text-amber">Customer note: “{order.customerNote}”</p>}

      {order.status === 'PLACED' && verification ? (
        <>
          <h3 className="mt-5 text-sm font-semibold uppercase tracking-wide text-ink-faint">Verify at current menu prices</h3>
          <BillTable lines={verification.lines} subtotal={verification.subtotalPaise} tax={verification.taxPaise} total={verification.totalPaise} />
          {verification.issues.length > 0 ? (
            <div className="mt-3 rounded-xl bg-danger-tint p-3 text-sm text-danger">
              <p className="flex items-center gap-2 font-semibold"><AlertTriangle className="size-4" /> Check before accepting</p>
              <ul className="mt-1 list-disc pl-6">{verification.issues.map((issue, index) => <li key={index}>{issue.message}</li>)}</ul>
            </div>
          ) : (
            <p className="mt-3 flex items-center gap-2 text-sm text-green-deep"><CheckCircle2 className="size-4" /> All items available at listed prices.</p>
          )}
          <div className="mt-5 flex flex-wrap gap-2">
            {REJECT_REASONS.map((r) => (
              <button key={r} type="button" onClick={() => setReason(r)} className={`rounded-full border px-3 py-1.5 text-xs ${reason === r ? 'border-danger bg-danger-tint text-danger' : 'border-line text-ink-soft'}`}>{r}</button>
            ))}
          </div>
          <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row">
            <ConfirmButton className="btn-secondary text-danger sm:flex-1" disabled={busy} confirmLabel={`Reject${reason ? `: ${reason}` : ''}?`} onConfirm={() => run(() => rejectOrder(order, reason || 'Rejected by counter', uid), 'Order rejected').then(onClose)}>
              Reject
            </ConfirmButton>
            <button type="button" className="btn-primary sm:flex-[2]" disabled={busy || verification.lines.length === 0 || verification.issues.length > 0} onClick={() => run(() => acceptOrder(order, verification, uid), `Accepted · ${formatPaise(verification.totalPaise)}`)}>
              {busy ? <Loader2 className="size-5 animate-spin" /> : `Accept & send to kitchen · ${formatPaise(verification.totalPaise)}`}
            </button>
          </div>
        </>
      ) : (
        <>
          {order.verifiedItems && (
            <BillTable lines={order.verifiedItems} subtotal={order.verifiedSubtotalPaise ?? 0} tax={order.verifiedTaxPaise ?? 0} total={order.verifiedTotalPaise ?? 0} paid={order.paidPaise} />
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            {canTransition(role, order.status, 'PREPARING') && <button className="btn-secondary" disabled={busy} onClick={() => run(() => markPreparing(order, uid), 'Marked preparing')}>Mark preparing</button>}
            {canTransition(role, order.status, 'READY') && <button className="btn-secondary" disabled={busy} onClick={() => run(() => markReady(order, uid), 'Marked ready')}>Mark ready</button>}
            {canTransition(role, order.status, 'SERVED') && <button className="btn-primary" disabled={busy} onClick={() => run(() => markServed(order, uid), 'Served')}>Mark served</button>}
            {canTransition(role, order.status, 'CANCELLED') && order.status !== 'SERVED' && (
              <ConfirmButton className="btn-ghost text-danger" disabled={busy} confirmLabel="Cancel this order?" onConfirm={() => run(() => cancelOrder(order, 'Cancelled by counter', uid), 'Order cancelled')}>
                Cancel order
              </ConfirmButton>
            )}
            {canTransition(role, order.status, 'CANCELLED') && order.status === 'SERVED' && order.paidPaise === 0 && (
              // Walk-out: nothing collected, so the bill is written off and leaves the board.
              <ConfirmButton className="btn-ghost text-danger" disabled={busy} confirmLabel="Write off unpaid bill?" onConfirm={() => run(() => cancelOrder(order, 'Unpaid — written off', uid), 'Bill written off')}>
                Write off (unpaid)
              </ConfirmButton>
            )}
          </div>
          {order.verifiedTotalPaise !== null && outstanding > 0 && order.status !== 'CANCELLED' && order.status !== 'REJECTED' && (
            <PaymentForm key={`${order.id}-${outstanding}`} order={order} outstanding={outstanding} busy={busy} onPay={(amount, method, note) => run(() => recordPayment(order, amount, method, note, uid), `${formatPaise(amount)} received`)} />
          )}
          {order.paidPaise > 0 && (order.status === 'CANCELLED' || order.status === 'REJECTED') && (
            <RefundBox order={order} busy={busy} onRefund={(method) => run(() => refundOrder(order, method, 'Refund after cancellation', uid), 'Refund recorded')} />
          )}
          {order.paymentStatus === 'PAID' && !['SERVED', 'CANCELLED', 'REJECTED'].includes(order.status) && (
            <p className="mt-4 text-sm text-green-deep">Paid in full — it closes once served.</p>
          )}
        </>
      )}
    </Modal>
  );
}

function BillTable({ lines, subtotal, tax, total, paid }: { lines: Order['verifiedItems'] & object; subtotal: number; tax: number; total: number; paid?: number }) {
  return (
    <table className="mt-2 w-full text-sm">
      <thead className="text-left text-xs uppercase tracking-wide text-ink-faint">
        <tr><th className="py-1.5 font-medium">Item</th><th className="py-1.5 text-right font-medium">Qty</th><th className="py-1.5 text-right font-medium">Rate</th><th className="py-1.5 text-right font-medium">Amount</th></tr>
      </thead>
      <tbody className="divide-y divide-line/60">
        {lines.map((line, index) => (
          <tr key={`${line.itemId}-${index}`}>
            <td className="py-2">
              {line.name}
              {line.options.length > 0 && <span className="block text-xs text-ink-faint">{line.options.map((o) => `${o.name}${o.additionalPricePaise ? ` +${formatPaise(o.additionalPricePaise)}` : ''}`).join(', ')}</span>}
            </td>
            <td className="py-2 text-right tabular-nums">{line.quantity}</td>
            <td className="py-2 text-right tabular-nums">{formatPaise(line.unitPricePaise)}</td>
            <td className="py-2 text-right tabular-nums">{formatPaise(line.lineTotalPaise)}</td>
          </tr>
        ))}
      </tbody>
      <tfoot className="border-t-2 border-ink/15">
        {tax > 0 && <tr><td colSpan={3} className="pt-2 text-right text-ink-soft">Subtotal</td><td className="pt-2 text-right tabular-nums">{formatPaise(subtotal)}</td></tr>}
        {tax > 0 && <tr><td colSpan={3} className="text-right text-ink-soft">Tax</td><td className="text-right tabular-nums">{formatPaise(tax)}</td></tr>}
        <tr><td colSpan={3} className="pt-2 text-right font-semibold">Total</td><td className="pt-2 text-right font-display text-lg font-semibold tabular-nums">{formatPaise(total)}</td></tr>
        {paid !== undefined && paid > 0 && <tr><td colSpan={3} className="text-right text-ink-soft">Paid</td><td className="text-right tabular-nums">{formatPaise(paid)}</td></tr>}
        {paid !== undefined && total - paid > 0 && <tr><td colSpan={3} className="text-right font-semibold text-amber">Due</td><td className="text-right font-semibold tabular-nums text-amber">{formatPaise(total - paid)}</td></tr>}
      </tfoot>
    </table>
  );
}

function PaymentForm({ order, outstanding, busy, onPay }: { order: Order; outstanding: number; busy: boolean; onPay: (amount: number, method: PaymentMethod, note: string) => Promise<void> }) {
  const [method, setMethod] = useState<PaymentMethod>('UPI');
  const [amountText, setAmountText] = useState(String(outstanding / 100));
  const [note, setNote] = useState('');
  const amount = rupeesToPaise(amountText);
  const invalid = amount === null || amount <= 0 || amount > outstanding;

  return (
    <div className="mt-6 rounded-2xl border border-line bg-paper-soft p-4">
      <h3 className="font-semibold">Record payment <span className="font-normal text-ink-faint">· {formatPaise(outstanding)} due</span></h3>
      <div className="mt-3 grid grid-cols-3 gap-2" role="radiogroup" aria-label="Payment method">
        {PAYMENT_METHODS.map((m) => (
          <button key={m} type="button" role="radio" aria-checked={method === m} onClick={() => setMethod(m)} className={`rounded-xl border py-2.5 text-sm font-semibold ${method === m ? 'border-green bg-green text-white' : 'border-line bg-card text-ink-soft'}`}>
            {m === 'UPI' ? 'UPI' : m === 'CASH' ? 'Cash' : 'Card'}
          </button>
        ))}
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor={`amount-${order.id}`}>Amount (₹)</label>
          <input id={`amount-${order.id}`} inputMode="decimal" className="field" value={amountText} onChange={(e) => setAmountText(e.target.value)} />
          {amount !== null && amount > outstanding && <p className="mt-1 text-xs text-danger">More than the amount due.</p>}
        </div>
        <div>
          <label className="label" htmlFor={`ref-${order.id}`}>Reference <span className="text-ink-faint">(optional)</span></label>
          <input id={`ref-${order.id}`} className="field" maxLength={100} value={note} onChange={(e) => setNote(e.target.value)} placeholder="UPI txn id / last 4" />
        </div>
      </div>
      <p className="mt-2 text-xs text-ink-faint">Never record card numbers, CVV or UPI PINs.</p>
      <ConfirmButton className="btn-primary mt-3 w-full" disabled={busy || invalid} confirmLabel={`Confirm ${formatPaise(amount ?? 0)} by ${method}`} onConfirm={() => onPay(amount ?? 0, method, note)}>
        {amount !== null && amount < outstanding ? `Record part payment · ${formatPaise(amount)}` : `Mark paid · ${formatPaise(amount ?? 0)}`}
      </ConfirmButton>
    </div>
  );
}

function RefundBox({ order, busy, onRefund }: { order: Order; busy: boolean; onRefund: (method: PaymentMethod) => Promise<void> }) {
  const [method, setMethod] = useState<PaymentMethod>('CASH');
  return (
    <div className="mt-5 rounded-xl bg-amber-tint p-3 text-sm text-amber">
      {formatPaise(order.paidPaise)} was collected on a cancelled order. Refund via:
      <div className="mt-2 grid grid-cols-3 gap-2" role="radiogroup" aria-label="Refund method">
        {PAYMENT_METHODS.map((m) => (
          <button key={m} type="button" role="radio" aria-checked={method === m} onClick={() => setMethod(m)} className={`rounded-lg border py-1.5 text-xs font-semibold ${method === m ? 'border-amber bg-amber text-white' : 'border-amber/30 bg-card text-ink-soft'}`}>
            {m === 'UPI' ? 'UPI' : m === 'CASH' ? 'Cash' : 'Card'}
          </button>
        ))}
      </div>
      <ConfirmButton className="btn-secondary mt-2 w-full" disabled={busy} confirmLabel={`Confirm ${formatPaise(order.paidPaise)} refund`} onConfirm={() => onRefund(method)}>
        Record full refund
      </ConfirmButton>
    </div>
  );
}
