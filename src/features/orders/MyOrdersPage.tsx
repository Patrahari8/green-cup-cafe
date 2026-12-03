import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { ChevronRight } from 'lucide-react';
import { ensureGuestSession } from '@/services/authService';
import { watchMyOrders } from '@/services/customerService';
import { formatTime } from '@/utils/time';
import { OrderStatusBadge } from '@/components/StatusBadge';
import { FullPageSpinner } from '@/components/Spinner';
import { EmptyState } from '@/components/EmptyState';
import type { Order } from '@/types/models';

export function MyOrdersPage() {
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let unsubscribe: (() => void) | undefined;
    let cancelled = false;
    ensureGuestSession()
      .then((user) => {
        if (!cancelled) unsubscribe = watchMyOrders(user.uid, setOrders, () => setError(true));
      })
      .catch(() => setError(true));
    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, []);

  if (error) return <EmptyState tone="error" title="Couldn’t load your orders" body="Check your connection and try again." />;
  if (!orders) return <FullPageSpinner />;
  if (orders.length === 0)
    return <EmptyState illustration="/images/illustrations/beans.webp" title="No orders yet" action={<Link to="/menu" className="btn-primary">Browse the menu</Link>} />;

  return (
    <div className="px-4 pt-5">
      <h1 className="font-display text-[28px] font-semibold">My orders</h1>
      <p className="text-sm text-ink-soft">On this phone</p>
      <ul className="card mt-5 divide-y divide-line/60">
        {orders.map((order) => (
          <li key={order.id}>
            <Link to={`/order/${order.id}`} className="flex items-center gap-3 p-4 hover:bg-paper-soft">
              <div className="flex-1">
                <p className="font-display text-lg font-semibold">{order.orderRef}</p>
                <p className="text-xs text-ink-faint">{formatTime(order.createdAt)} · {order.items.reduce((s, l) => s + l.quantity, 0)} items</p>
              </div>
              <OrderStatusBadge status={order.status} />
              <ChevronRight className="size-4 text-ink-faint" />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
