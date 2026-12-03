import { useEffect, useRef, useState } from 'react';
import { ChefHat, Clock, Volume2, VolumeX, Loader2 } from 'lucide-react';
import { useSession } from '@/app/contexts';
import { StaffLayout } from '@/layouts/StaffLayout';
import { markPreparing, markReady, watchKitchenQueue } from '@/services/staffService';
import { useNow } from '@/hooks/useNow';
import { useChime } from '@/hooks/useChime';
import { minutesSince } from '@/utils/time';
import { useToast } from '@/store/toastStore';
import type { Order } from '@/types/models';

/** Kitchen display: large text, two big actions, dark background for a bright kitchen screen. */
export function KitchenPage() {
  const { staff } = useSession();
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [soundOn, setSoundOn] = useState(false);
  const now = useNow(15000);
  const chime = useChime();
  const showToast = useToast((s) => s.show);
  const known = useRef<Set<string> | null>(null);

  useEffect(
    () =>
      watchKitchenQueue(
        (next) => {
          setOrders(next);
          setError(null);
        },
        (failure) => setError(failure.message),
      ),
    [],
  );

  useEffect(() => {
    if (!orders) return;
    const ids = new Set(orders.map((o) => o.id));
    if (known.current && soundOn && [...ids].some((id) => !known.current!.has(id))) chime();
    known.current = ids;
  }, [orders, soundOn, chime]);

  const advance = async (order: Order) => {
    if (!staff) return;
    setBusyId(order.id);
    try {
      if (order.status === 'ACCEPTED') await markPreparing(order, staff.uid);
      else await markReady(order, staff.uid);
    } catch {
      showToast('Update failed — check the connection', 'error');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <StaffLayout
      dark
      actions={
        <button type="button" onClick={() => { setSoundOn((on) => !on); if (!soundOn) chime(); }} className={`chip ${soundOn ? 'bg-white text-[#17140f]' : 'bg-white/10 text-white/70'}`}>
          {soundOn ? <Volume2 className="size-3.5" /> : <VolumeX className="size-3.5" />} Sound
        </button>
      }
    >
      {error && <p role="alert" className="mx-4 mt-3 rounded-xl bg-red-900/60 px-3 py-2 text-sm">Connection problem — retrying automatically.</p>}
      {!orders ? (
        <div className="grid min-h-[60dvh] place-items-center text-white/60"><Loader2 className="size-8 animate-spin" /></div>
      ) : orders.length === 0 ? (
        <div className="grid min-h-[70dvh] place-items-center text-center text-white/50">
          <div>
            <ChefHat className="mx-auto size-16" strokeWidth={1.2} />
            <p className="mt-4 font-display text-3xl">All caught up</p>
            <p className="mt-1">New accepted orders appear here automatically.</p>
          </div>
        </div>
      ) : (
        <div className="grid gap-4 p-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {orders.map((order) => {
            const age = minutesSince(order.acceptedAt ?? order.createdAt, now);
            const preparing = order.status === 'PREPARING';
            return (
              <article key={order.id} className={`flex flex-col rounded-2xl border-2 p-5 ${preparing ? 'border-amber-400/70 bg-[#2a2216]' : 'border-white/15 bg-[#221e18]'}`}>
                <header className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm uppercase tracking-[0.2em] text-white/50">Table</p>
                    <p className="font-display text-5xl font-semibold leading-none">{order.tableNumber}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-display text-xl">{order.orderRef}</p>
                    <p className={`mt-1 inline-flex items-center gap-1 text-lg font-semibold ${age >= 15 ? 'text-red-400' : 'text-white/70'}`}>
                      <Clock className="size-4" /> {age} min
                    </p>
                  </div>
                </header>
                <ul className="mt-4 flex-1 space-y-2.5 border-t border-white/10 pt-4">
                  {(order.verifiedItems ?? []).map((line, index) => (
                    <li key={`${line.itemId}-${index}`} className="text-[22px] leading-snug">
                      <span className="mr-2 font-bold text-amber-300">{line.quantity}×</span>
                      {line.name}
                      {line.options.length > 0 && <span className="block pl-9 text-base text-white/60">{line.options.map((o) => o.name).join(', ')}</span>}
                    </li>
                  ))}
                </ul>
                {order.customerNote && <p className="mt-4 rounded-xl bg-amber-300 px-3 py-2 text-lg font-semibold text-[#2a2216]">⚠ {order.customerNote}</p>}
                <button
                  type="button"
                  disabled={busyId === order.id}
                  onClick={() => advance(order)}
                  className={`mt-5 min-h-16 rounded-2xl text-xl font-bold transition active:scale-[0.98] disabled:opacity-60 ${preparing ? 'bg-green text-white' : 'bg-white text-[#17140f]'}`}
                >
                  {busyId === order.id ? <Loader2 className="mx-auto size-6 animate-spin" /> : preparing ? 'Mark ready' : 'Start preparing'}
                </button>
              </article>
            );
          })}
        </div>
      )}
    </StaffLayout>
  );
}
