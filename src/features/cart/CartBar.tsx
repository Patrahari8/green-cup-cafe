import { Link } from 'react-router';
import { ShoppingBag, ChevronRight } from 'lucide-react';
import { useMenu } from '@/app/contexts';
import { cartCount, useCartStore } from '@/store/cartStore';
import { useCanOrder } from '@/hooks/useCanOrder';
import { formatPaise } from '@/utils/money';
import { estimateCart } from './estimate';

/** Sticky summary at the bottom of the menu. */
export function CartBar() {
  const lines = useCartStore((state) => state.lines);
  const canOrder = useCanOrder();
  const { lookup } = useMenu();
  const count = cartCount(lines);
  if (!canOrder || count === 0 || !lookup) return null;
  const { totalPaise } = estimateCart(lines, lookup);

  return (
    <div className="no-print fixed inset-x-0 bottom-0 z-40 mx-auto max-w-xl px-4 safe-bottom">
      <Link
        to="/cart"
        className="flex items-center gap-3 rounded-2xl bg-green px-4 py-3.5 text-white transition active:scale-[0.99]"
        style={{ boxShadow: 'var(--shadow-lift)' }}
      >
        <span className="relative grid size-10 place-items-center rounded-xl bg-white/15">
          <ShoppingBag className="size-5" />
          <span className="absolute -right-1.5 -top-1.5 grid size-5 place-items-center rounded-full bg-white text-[11px] font-bold text-green-deep">
            {count}
          </span>
        </span>
        <span className="flex-1 leading-tight">
          <span className="block text-[15px] font-semibold">View order</span>
          <span className="block text-xs text-white/80">{count} item{count > 1 ? 's' : ''} · {formatPaise(totalPaise)}</span>
        </span>
        <ChevronRight className="size-5" />
      </Link>
    </div>
  );
}
