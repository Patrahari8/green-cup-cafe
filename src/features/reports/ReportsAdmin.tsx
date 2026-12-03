import { useCallback, useEffect, useMemo, useState } from 'react';
import { Download, RefreshCw } from 'lucide-react';
import { loadReportData } from '@/services/reportService';
import { buildReport, toCsv } from '@/utils/report';
import { formatPaise } from '@/utils/money';
import { dayBounds, formatDateTime, todayKey } from '@/utils/time';
import { Spinner } from '@/components/Spinner';
import { OrderStatusBadge, PaymentBadge } from '@/components/StatusBadge';
import type { Order, Payment } from '@/types/models';

export function ReportsAdmin() {
  const [from, setFrom] = useState(todayKey());
  const [to, setTo] = useState(todayKey());
  const [data, setData] = useState<{ orders: Order[]; payments: Payment[]; truncated: boolean } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const start = dayBounds(from).start;
      const end = dayBounds(to < from ? from : to).end;
      setData(await loadReportData(start, end));
    } catch (failure) {
      setError((failure as Error).message);
    } finally {
      setLoading(false);
    }
  }, [from, to]);

  useEffect(() => {
    void run();
    // Only auto-run on first open; later runs are explicit to save reads.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const report = useMemo(() => (data ? buildReport(data.orders, data.payments) : null), [data]);

  const exportCsv = () => {
    if (!data) return;
    const rows: (string | number)[][] = [
      ['Order ref', 'Created', 'Name', 'Status', 'Payment', 'Verified total (₹)', 'Paid (₹)', 'Items'],
      ...data.orders.map((o) => [
        o.orderRef,
        formatDateTime(o.createdAt),
        o.customerName,
        o.status,
        o.paymentStatus,
        o.verifiedTotalPaise !== null ? (o.verifiedTotalPaise / 100).toFixed(2) : '',
        (o.paidPaise / 100).toFixed(2),
        (o.verifiedItems ?? []).map((l) => `${l.quantity}x ${l.name}`).join('; '),
      ]),
    ];
    const blob = new Blob(['﻿' + toCsv(rows)], { type: 'text/csv;charset=utf-8' });
    const anchor = document.createElement('a');
    anchor.href = URL.createObjectURL(blob);
    anchor.download = `green-cup-orders-${from}_to_${to}.csv`;
    anchor.click();
    URL.revokeObjectURL(anchor.href);
  };

  return (
    <div>
      <div className="flex flex-wrap items-end gap-3">
        <div>
          <label className="label" htmlFor="from">From</label>
          <input id="from" type="date" className="field" value={from} max={todayKey()} onChange={(e) => setFrom(e.target.value)} />
        </div>
        <div>
          <label className="label" htmlFor="to">To</label>
          <input id="to" type="date" className="field" value={to} max={todayKey()} onChange={(e) => setTo(e.target.value)} />
        </div>
        <button className="btn-primary" onClick={run} disabled={loading}><RefreshCw className={`size-4 ${loading ? 'animate-spin' : ''}`} /> Run report</button>
        <button className="btn-secondary" onClick={exportCsv} disabled={!data || data.orders.length === 0}><Download className="size-4" /> CSV</button>
      </div>
      <p className="mt-2 text-xs text-ink-faint">Based on staff-entered records. Not a formal accounting or GST system.</p>
      {error && <p className="mt-4 rounded-xl bg-danger-tint p-3 text-sm text-danger">{error}</p>}
      {loading && !report && <div className="mt-8"><Spinner label="Crunching numbers" /></div>}
      {data?.truncated && <p className="mt-4 rounded-xl bg-amber-tint p-3 text-sm text-amber">Range is large — showing the first 2,000 records. Narrow the dates for exact totals.</p>}

      {report && (
        <>
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Stat label="Order value (verified)" value={formatPaise(report.grossSalesPaise)} hint={`${report.acceptedOrders} accepted orders`} strong />
            <Stat label="Money collected" value={formatPaise(report.collectedPaise)} hint="Payments minus refunds" strong />
            <Stat label="Outstanding" value={formatPaise(report.outstandingPaise)} hint="Accepted but unpaid" />
            <Stat label="Orders" value={String(report.totalOrders)} hint={`${report.rejectedOrders} rejected · ${report.cancelledOrders} cancelled · ${report.pendingOrders} pending`} />
          </div>

          <div className="mt-6 grid gap-5 lg:grid-cols-[1fr_2fr]">
            <section className="card p-5">
              <h3 className="font-display text-lg font-semibold">By payment method</h3>
              <ul className="mt-3 space-y-3">
                {(['UPI', 'CASH', 'CARD'] as const).map((method) => {
                  const amount = report.byMethod[method];
                  const share = report.collectedPaise > 0 ? Math.max(0, amount) / report.collectedPaise : 0;
                  return (
                    <li key={method}>
                      <div className="flex justify-between text-sm"><span className="font-medium">{method === 'UPI' ? 'UPI' : method === 'CASH' ? 'Cash' : 'Card'}</span><span className="tabular-nums">{formatPaise(amount)}</span></div>
                      <div className="mt-1 h-2 rounded-full bg-ink/8"><div className="h-2 rounded-full bg-green" style={{ width: `${Math.round(share * 100)}%` }} /></div>
                    </li>
                  );
                })}
              </ul>
            </section>
            <section className="card overflow-hidden">
              <h3 className="px-5 pt-5 font-display text-lg font-semibold">Item-wise sales</h3>
              {report.items.length === 0 ? (
                <p className="px-5 py-6 text-sm text-ink-faint">No accepted orders in this range.</p>
              ) : (
                <table className="mt-3 w-full text-sm">
                  <thead className="bg-paper-soft text-left text-xs uppercase tracking-wide text-ink-faint"><tr><th className="px-5 py-2">Item</th><th className="px-5 py-2 text-right">Qty</th><th className="px-5 py-2 text-right">Sales</th></tr></thead>
                  <tbody className="divide-y divide-line/60">
                    {report.items.map((item) => (
                      <tr key={item.itemId}><td className="px-5 py-2">{item.name}</td><td className="px-5 py-2 text-right tabular-nums">{item.quantity}</td><td className="px-5 py-2 text-right tabular-nums">{formatPaise(item.salesPaise)}</td></tr>
                    ))}
                  </tbody>
                </table>
              )}
            </section>
          </div>

          <section className="card mt-6 overflow-hidden">
            <h3 className="px-5 pt-5 font-display text-lg font-semibold">Orders</h3>
            <OrderHistory orders={data?.orders ?? []} />
          </section>
        </>
      )}
    </div>
  );
}

const HISTORY_PAGE = 25;

function OrderHistory({ orders }: { orders: Order[] }) {
  const [page, setPage] = useState(0);
  const sorted = [...orders].reverse();
  const pages = Math.max(1, Math.ceil(sorted.length / HISTORY_PAGE));
  const visible = sorted.slice(page * HISTORY_PAGE, (page + 1) * HISTORY_PAGE);
  if (orders.length === 0) return <p className="px-5 py-6 text-sm text-ink-faint">No orders in this range.</p>;
  return (
    <>
      <div className="overflow-x-auto">
        <table className="mt-3 w-full min-w-[640px] text-sm">
          <thead className="bg-paper-soft text-left text-xs uppercase tracking-wide text-ink-faint">
            <tr><th className="px-5 py-2">Ref</th><th className="px-5 py-2">Time</th><th className="px-5 py-2">Name</th><th className="px-5 py-2">Status</th><th className="px-5 py-2">Payment</th><th className="px-5 py-2 text-right">Total</th></tr>
          </thead>
          <tbody className="divide-y divide-line/60">
            {visible.map((order) => (
              <tr key={order.id}>
                <td className="px-5 py-2 font-medium">{order.orderRef}</td>
                <td className="px-5 py-2 text-ink-soft">{formatDateTime(order.createdAt)}</td>
                <td className="px-5 py-2">{order.customerName || '—'}</td>
                <td className="px-5 py-2"><OrderStatusBadge status={order.status} /></td>
                <td className="px-5 py-2"><PaymentBadge status={order.paymentStatus} /></td>
                <td className="px-5 py-2 text-right tabular-nums">{order.verifiedTotalPaise !== null ? formatPaise(order.verifiedTotalPaise) : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex items-center justify-end gap-2 px-5 py-3 text-sm">
        <span className="text-ink-faint">Page {page + 1} of {pages}</span>
        <button className="btn-secondary min-h-0 py-1.5" disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</button>
        <button className="btn-secondary min-h-0 py-1.5" disabled={page + 1 >= pages} onClick={() => setPage(page + 1)}>Next</button>
      </div>
    </>
  );
}

function Stat({ label, value, hint, strong }: { label: string; value: string; hint: string; strong?: boolean }) {
  return (
    <div className={`card p-5 ${strong ? 'border-green/30' : ''}`}>
      <p className="text-xs font-medium uppercase tracking-wide text-ink-faint">{label}</p>
      <p className={`mt-1 font-display text-[28px] font-semibold tabular-nums ${strong ? 'text-green-deep' : ''}`}>{value}</p>
      <p className="mt-0.5 text-xs text-ink-soft">{hint}</p>
    </div>
  );
}
