import { Link, Outlet, useLocation } from 'react-router';
import { ReceiptText } from 'lucide-react';
import { Logo } from '@/components/Logo';
import { OfflineBanner } from '@/components/OfflineBanner';
import { useCartStore } from '@/store/cartStore';
import { CartBar } from '@/features/cart/CartBar';
import { IS_STATIC } from '@/utils/appMode';

export function CustomerLayout() {
  const table = useCartStore((state) => state.table);
  const { pathname } = useLocation();
  const showCartBar = pathname.startsWith('/menu') || pathname === '/';

  return (
    // On wide screens the phone-sized column sits on a deeper paper backdrop like a menu card.
    <div className="paper-texture relative mx-auto flex min-h-dvh w-full max-w-xl flex-col sm:my-0 sm:border-x sm:border-line sm:shadow-[0_0_60px_-20px_rgb(30_27_23/0.25)]">
      <OfflineBanner />
      <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-line/60 bg-paper/90 px-4 py-2.5 backdrop-blur-md">
        <Link to={table ? '/menu' : '/'} className="flex items-center gap-2.5" aria-label="Menu home">
          <Logo size={40} />
          <span className="leading-none">
            <span className="block font-display text-[11px] italic text-ink-soft">The</span>
            <span className="block font-display text-[17px] font-semibold tracking-tight">Green Cup Cafe</span>
          </span>
        </Link>
        <div className="flex items-center gap-2">
          {table && (
            <span className="chip bg-green-tint text-green-deep" aria-label={`You are at ${table.label}`}>
              {table.label}
            </span>
          )}
          {table && !IS_STATIC && (
            <Link to="/orders" className="btn-ghost size-10 min-h-0 px-0" aria-label="My orders">
              <ReceiptText className="size-5" />
            </Link>
          )}
        </div>
      </header>
      <main className="flex-1 pb-28">
        <Outlet />
      </main>
      {showCartBar && <CartBar />}
    </div>
  );
}
