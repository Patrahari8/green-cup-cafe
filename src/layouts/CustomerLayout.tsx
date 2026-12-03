import { Link, Outlet, useLocation } from 'react-router';
import { ReceiptText } from 'lucide-react';
import { Logo } from '@/components/Logo';
import { VegMark } from '@/components/VegMark';
import { OfflineBanner } from '@/components/OfflineBanner';
import { useCartStore } from '@/store/cartStore';
import { CartBar } from '@/features/cart/CartBar';
import { IS_STATIC } from '@/utils/appMode';

export function CustomerLayout() {
  const table = useCartStore((state) => state.table);
  const { pathname } = useLocation();
  const showCartBar = pathname.startsWith('/menu') || pathname === '/';

  return (
    // Forest frame + cream "sheet": the header reads as the top of the poster/menu card.
    // On wide screens the phone-sized column sits on a deeper paper backdrop.
    <div className="relative mx-auto flex min-h-dvh w-full max-w-xl flex-col bg-forest-800 sm:shadow-[0_0_60px_-20px_rgb(30_27_23/0.35)]">
      <OfflineBanner />
      <header className="sticky top-0 z-30 flex h-[61px] items-center justify-between gap-3 bg-forest-800 px-4 text-cream">
        <Link to={table ? '/menu' : '/'} className="flex items-center gap-2.5" aria-label="Menu home">
          <Logo size={40} />
          <span className="leading-none">
            <span className="block font-display text-[11px] italic text-sage-200">The</span>
            <span className="block font-display text-[17px] font-semibold tracking-tight">Green Cup Cafe</span>
          </span>
        </Link>
        <div className="flex items-center gap-2">
          {table ? (
            <span className="chip border border-sage-300/40 bg-white/5 text-cream" aria-label={`You are at ${table.label}`}>
              {table.label}
            </span>
          ) : (
            <span className="chip border border-sage-300/40 bg-white/5 text-cream">
              <span className="grid size-3.5 place-items-center rounded-[3px] bg-cream"><VegMark size={11} /></span>
              100% Veg
            </span>
          )}
          {table && !IS_STATIC && (
            <Link to="/orders" className="grid size-10 place-items-center rounded-full text-cream hover:bg-white/10" aria-label="My orders">
              <ReceiptText className="size-5" />
            </Link>
          )}
        </div>
      </header>
      {/* Extra forest below the header (scrolls away) so green and the cream intro read as equal bands. */}
      <main className={`${pathname === '/' ? '' : 'mt-8 '}flex-1 overflow-clip rounded-t-[26px] bg-paper pb-28`}>
        <Outlet />
      </main>
      {showCartBar && <CartBar />}
    </div>
  );
}
