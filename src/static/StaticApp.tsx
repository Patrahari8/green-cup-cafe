import { lazy, Suspense, useMemo } from 'react';
import { createHashRouter, RouterProvider } from 'react-router';
import { MenuContext, SettingsContext } from '@/app/contexts';
import { buildStaticMenu, STATIC_SETTINGS } from '@/data/staticMenu';
import { buildMenuLookup } from '@/utils/pricing';
import { CustomerLayout } from '@/layouts/CustomerLayout';
import { LandingPage } from '@/features/customer/LandingPage';
import { MenuPage } from '@/features/menu/MenuPage';
import { ItemPage } from '@/features/menu/ItemPage';
import { CartPage } from '@/features/cart/CartPage';
import { EmptyState } from '@/components/EmptyState';
import { RouteError } from '@/components/RouteError';
import { FullPageSpinner } from '@/components/Spinner';
import { Toaster } from '@/components/Toast';
import { StaticTableEntry } from './StaticTableEntry';
import { WhatsAppCheckout } from './WhatsAppCheckout';

const DesignSystemPage = lazy(() => import('@/features/design/DesignSystemPage').then((m) => ({ default: m.DesignSystemPage })));
const QrCardsPage = lazy(() => import('./QrCardsPage').then((m) => ({ default: m.QrCardsPage })));

// Hash routing: GitHub Pages has no server rewrites, so /#/menu always loads.
const router = createHashRouter(
  [
    {
      element: <CustomerLayout />,
      children: [
        { path: '/', element: <LandingPage /> },
        { path: '/t/:tableNumber', element: <StaticTableEntry /> },
        { path: '/menu', element: <MenuPage /> },
        { path: '/menu/:categoryId', element: <MenuPage /> },
        { path: '/item/:itemId', element: <ItemPage /> },
        { path: '/cart', element: <CartPage /> },
        { path: '/checkout', element: <WhatsAppCheckout /> },
      ],
    },
    { path: '/design-system', element: <Suspense fallback={<FullPageSpinner />}><DesignSystemPage /></Suspense> },
    { path: '/qr-cards', element: <Suspense fallback={<FullPageSpinner />}><QrCardsPage /></Suspense> },
    { path: '*', element: <EmptyState title="Page not found" action={<a className="btn-secondary" href="#/">Go home</a>} /> },
  ].map((route) => ({ ...route, errorElement: <RouteError /> })),
);

/** GitHub Pages build: the printed menu, a cart, and ordering over WhatsApp. No backend. */
export function StaticApp() {
  const menuValue = useMemo(() => {
    const menu = buildStaticMenu();
    return { menu, lookup: buildMenuLookup(menu), loading: false, error: null };
  }, []);
  return (
    <SettingsContext.Provider value={STATIC_SETTINGS}>
      <MenuContext.Provider value={menuValue}>
        <RouterProvider router={router} />
        <Toaster />
      </MenuContext.Provider>
    </SettingsContext.Provider>
  );
}
