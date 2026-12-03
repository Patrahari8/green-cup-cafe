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
      {/* Pinned part is 76px (18 top + 46 logo + 12); the other 18px of the 30px bottom
          padding is the main's top margin, which scrolls away. MenuPage's top-[76px]/scroll-mt depend on it. */}
      <header className="sticky top-0 z-30 flex h-[76px] items-start justify-between gap-3 bg-forest-800 px-5 pt-[18px] text-cream">
        <Link to={table ? '/menu' : '/'} className="flex flex-1 items-center gap-3" aria-label="Menu home">
          <Logo size={46} className="rounded-full bg-cream" />
          <span>
            <span className="block font-display text-[13px] italic leading-tight text-sage-200">The</span>
            <span className="block font-display text-[20px] font-semibold leading-[1.05] text-cream">Green Cup Cafe</span>
          </span>
        </Link>
        <div className="flex items-center gap-2">
          {table ? (
            <span className="mt-2 flex items-center gap-1.5 rounded-full border border-cream/40 px-2.5 py-1.5 text-xs font-semibold text-cream" aria-label={`You are at ${table.label}`}>
              {table.label}
            </span>
          ) : (
            <span className="mt-2 flex items-center gap-1.5 rounded-full border border-cream/40 px-2.5 py-1.5 text-xs font-semibold text-cream">
              <VegMark size={14} color="#8FD18F" />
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
      <main className={`${pathname === '/' ? '' : 'mt-[18px] '}flex-1 overflow-clip rounded-t-[26px] bg-paper pb-28`}>
        <Outlet />
      </main>
      {showCartBar && <CartBar />}
    </div>
  );
}
