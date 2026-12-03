import { useEffect, useMemo, useRef, useState } from 'react';
import { BellRing, ReceiptText, Volume2, VolumeX, CheckCheck, Clock } from 'lucide-react';
import { useMenu, useSession } from '@/app/contexts';
import { StaffLayout } from '@/layouts/StaffLayout';
import {
  rejectOrder,
  resolveRequest,
  watchActiveOrders,
  watchIncomingOrders,
  watchOpenAssistance,
  watchOpenBillRequests,
  watchOrdersToSettle,
} from '@/services/staffService';
import { useNow } from '@/hooks/useNow';
import { useChime } from '@/hooks/useChime';
import { formatPaise } from '@/utils/money';
import { minutesSince } from '@/utils/time';
import { OrderStatusBadge, PaymentBadge } from '@/components/StatusBadge';
import { Spinner } from '@/components/Spinner';
import { ConfirmButton } from '@/components/ConfirmButton';
import { useToast } from '@/store/toastStore';
import { OrderDetailModal } from './OrderDetailModal';
import type { AssistanceRequest, BillRequest, Order } from '@/types/models';

export function ReceptionPage() {
  const { staff } = useSession();
  const [incoming, setIncoming] = useState<Order[] | null>(null);
  const [active, setActive] = useState<Order[] | null>(null);
  const [toSettle, setToSettle] = useState<Order[] | null>(null);
  const [bills, setBills] = useState<BillRequest[]>([]);
  const [help, setHelp] = useState<AssistanceRequest[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [soundOn, setSoundOn] = useState(false);
  const now = useNow(20000);
  const chime = useChime();
  const showToast = useToast((s) => s.show);
  const knownPlaced = useRef<Set<string> | null>(null);

  useEffect(() => {
    const onError = (failure: Error) => setError(failure.message);
    const unsubscribers = [
      watchIncomingOrders((next) => {
        setIncoming(next);
        setError(null);
      }, onError),
      watchActiveOrders(setActive, onError),
      watchOrdersToSettle(setToSettle, onError),
      watchOpenBillRequests(setBills, onError),
      watchOpenAssistance(setHelp, onError),
    ];
    return () => unsubscribers.forEach((unsubscribe) => unsubscribe());
  }, []);

  // Chime + browser tab title when a NEW order lands (not on first load).
  useEffect(() => {
    if (!incoming) return;
    const placed = new Set(incoming.map((o) => o.id));
    const previous = knownPlaced.current;
    if (previous && [...placed].some((id) => !previous.has(id)) && soundOn) chime();
    knownPlaced.current = placed;
    document.title = placed.size > 0 ? `(${placed.size}) New orders · Green Cup` : 'Reception · Green Cup';
  }, [incoming, soundOn, chime]);

  const columns = useMemo(
    () => ({ incoming: incoming ?? [], inProgress: active ?? [], toSettle: toSettle ?? [] }),
    [incoming, active, toSettle],
  );
  const accepted = useMemo(() => [...columns.inProgress, ...columns.toSettle], [columns]);
  const loaded = incoming !== null && active !== null && toSettle !== null;

  const selected = [...columns.incoming, ...accepted].find((o) => o.id === selectedId) ?? null;
  const uid = staff?.uid ?? '';

  return (
    <StaffLayout
      actions={
        <button type="button" onClick={() => { setSoundOn((on) => !on); if (!soundOn) chime(); }} className={`chip ${soundOn ? 'bg-green-tint text-green-deep' : 'bg-ink/5 text-ink-soft'}`}>
          {soundOn ? <Volume2 className="size-3.5" /> : <VolumeX className="size-3.5" />} Sound {soundOn ? 'on' : 'off'}
        </button>
      }
    >
      {error && <p role="alert" className="mx-4 mt-3 rounded-xl bg-danger-tint px-3 py-2 text-sm text-danger lg:mx-6">Connection problem: {error}. Updates resume automatically.</p>}
      {!loaded ? (
        <div className="grid min-h-[50dvh] place-items-center"><Spinner label="Loading live orders" /></div>
      ) : (
        <div className="grid gap-4 p-4 lg:grid-cols-[1fr_1fr_1fr_320px] lg:p-6">
          <Column
            title="New"
            hint="Verify & accept"
            count={columns.incoming.length}
            accent
            action={
              columns.incoming.length > 3 && (
                // Emergency brake for spam: pair with Settings → "Accepting QR orders" off.
                <ConfirmButton
                  className="btn-ghost min-h-0 px-2 py-1 text-xs text-danger"
                  confirmLabel={`Reject all ${columns.incoming.length}?`}
                  onConfirm={async () => {
                    const results = await Promise.allSettled(columns.incoming.map((o) => rejectOrder(o, 'Rejected in bulk by counter', uid)));
                    showToast(`${results.filter((r) => r.status === 'fulfilled').length} orders rejected`);
                  }}
                >
                  Reject all
                </ConfirmButton>
              )
            }
          >
            {columns.incoming.map((order) => <OrderCard key={order.id} order={order} now={now} onOpen={() => setSelectedId(order.id)} />)}
          </Column>
          <Column title="In progress" hint="Being made → ready" count={columns.inProgress.length}>
            {columns.inProgress.map((order) => <OrderCard key={order.id} order={order} now={now} onOpen={() => setSelectedId(order.id)} />)}
          </Column>
          <Column title="To settle" hint="Served, awaiting payment" count={columns.toSettle.length}>
            {columns.toSettle.map((order) => <OrderCard key={order.id} order={order} now={now} onOpen={() => setSelectedId(order.id)} />)}
          </Column>
          <aside className="space-y-4">
            <RequestsPanel
              bills={bills}
              help={help}
              now={now}
              onResolveBill={async (request) => {
                await resolveRequest('billRequests', request.id, uid);
                showToast(`Bill request from ${request.customerName || 'guest'} done`);
              }}
              onResolveHelp={async (request) => {
                await resolveRequest('assistanceRequests', request.id, uid);
                showToast(`${request.customerName || 'Guest'} helped`);
              }}
            />
          </aside>
        </div>
      )}
      {selected && <OrderDetailModal order={selected} onClose={() => setSelectedId(null)} />}
    </StaffLayout>
  );
}

function Column({ title, hint, count, accent, action, children }: { title: string; hint: string; count: number; accent?: boolean; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="min-w-0">
      <header className="mb-3 flex items-baseline gap-2 px-1">
        <h2 className="font-display text-xl font-semibold">{title}</h2>
        <span className={`chip ${accent && count > 0 ? 'bg-amber text-white' : 'bg-ink/8 text-ink-soft'}`}>{count}</span>
        <span className="ml-auto text-xs text-ink-faint">{hint}</span>
        {action}
      </header>
      <div className="space-y-3">
        {count === 0 ? <p className="rounded-2xl border border-dashed border-line px-4 py-8 text-center text-sm text-ink-faint">Nothing here</p> : children}
      </div>
    </section>
  );
}

function OrderCard({ order, now, onOpen }: { order: Order; now: number; onOpen: () => void }) {
  const { lookup } = useMenu();
  const age = minutesSince(order.createdAt, now);
  const itemCount = order.items.reduce((sum, line) => sum + line.quantity, 0);
  const late = order.status === 'PLACED' ? age >= 3 : age >= 25;
  return (
    <button type="button" onClick={onOpen} className={`card block w-full p-4 text-left transition hover:-translate-y-0.5 hover:shadow-md ${order.status === 'PLACED' ? 'border-amber/50' : ''}`}>
      <div className="flex items-center gap-2">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-green font-display text-lg font-bold uppercase text-white" aria-hidden>
          {(order.customerName || '?').trim().charAt(0)}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-[17px] font-semibold leading-tight">{order.customerName || 'Guest'}</p>
          <p className="truncate text-xs text-ink-faint">{order.orderRef} · {itemCount} item{itemCount > 1 ? 's' : ''}</p>
        </div>
        <span className={`flex items-center gap-1 text-xs font-semibold ${late ? 'text-danger' : 'text-ink-faint'}`}><Clock className="size-3" />{age}m</span>
      </div>
      <p className="mt-2.5 line-clamp-2 text-sm text-ink-soft">
        {order.items.map((line) => `${line.quantity}× ${lookup?.items.get(line.itemId)?.name ?? line.itemId}`).join(', ')}
      </p>
      {order.customerNote && <p className="mt-1.5 line-clamp-1 text-xs italic text-amber">Note: {order.customerNote}</p>}
      <div className="mt-3 flex items-center gap-2">
        <OrderStatusBadge status={order.status} />
        {order.verifiedTotalPaise !== null && <PaymentBadge status={order.paymentStatus} />}
        {order.verifiedTotalPaise !== null && <span className="ml-auto font-display font-semibold tabular-nums">{formatPaise(order.verifiedTotalPaise)}</span>}
      </div>
    </button>
  );
}

function RequestsPanel({
  bills,
  help,
  now,
  onResolveBill,
  onResolveHelp,
}: {
  bills: BillRequest[];
  help: AssistanceRequest[];
  now: number;
  onResolveBill: (request: BillRequest) => Promise<void>;
  onResolveHelp: (request: AssistanceRequest) => Promise<void>;
}) {
  const total = bills.length + help.length;
  return (
    <section className="card p-4">
      <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
        Requests {total > 0 && <span className="chip bg-amber text-white">{total}</span>}
      </h2>
      {total === 0 && <p className="mt-3 text-sm text-ink-faint">No open requests.</p>}
      <ul className="mt-2 space-y-2">
        {bills.map((request) => (
          <li key={request.id} className="flex items-center gap-3 rounded-xl bg-amber-tint/70 px-3 py-2.5">
            <ReceiptText className="size-4 text-amber" />
            <span className="flex-1 text-sm"><strong>{request.customerName || 'A guest'}</strong> wants the bill <span className="text-ink-faint">· {minutesSince(request.createdAt, now)}m</span></span>
            <button type="button" className="btn-secondary min-h-0 px-3 py-1.5 text-xs" onClick={() => onResolveBill(request)}><CheckCheck className="size-3.5" /> Done</button>
          </li>
        ))}
        {help.map((request) => (
          <li key={request.id} className="flex items-center gap-3 rounded-xl bg-green-tint/70 px-3 py-2.5">
            <BellRing className="size-4 text-green-deep" />
            <span className="flex-1 text-sm">
              <strong>{request.customerName || 'A guest'}</strong> {request.message ? `— ${request.message}` : 'needs help'}
              <span className="text-ink-faint"> · {minutesSince(request.createdAt, now)}m</span>
            </span>
            <button type="button" className="btn-secondary min-h-0 px-3 py-1.5 text-xs" onClick={() => onResolveHelp(request)}><CheckCheck className="size-3.5" /> Done</button>
          </li>
        ))}
      </ul>
    </section>
  );
}

