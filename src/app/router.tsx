import { lazy, Suspense, type ReactNode } from 'react';
import { createBrowserRouter, Navigate } from 'react-router';
import { FullPageSpinner } from '@/components/Spinner';
import { CustomerLayout } from '@/layouts/CustomerLayout';
import { LandingPage } from '@/features/customer/LandingPage';
import { TableEntryPage } from '@/features/customer/TableEntryPage';
import { RequestBillPage, RequestHelpPage } from '@/features/customer/RequestPages';
import { MenuPage } from '@/features/menu/MenuPage';
import { ItemPage } from '@/features/menu/ItemPage';
import { CartPage } from '@/features/cart/CartPage';
import { CheckoutPage } from '@/features/cart/CheckoutPage';
import { OrderStatusPage } from '@/features/orders/OrderStatusPage';
import { MyOrdersPage } from '@/features/orders/MyOrdersPage';
import { RequireRole } from '@/features/staff/RequireRole';
import { EmptyState } from '@/components/EmptyState';
import { RouteError } from '@/components/RouteError';

// Staff/admin screens load on demand so a customer's phone only downloads the menu app.
const StaffLoginPage = lazy(() => import('@/features/staff/StaffLoginPage').then((m) => ({ default: m.StaffLoginPage })));
const ReceptionPage = lazy(() => import('@/features/reception/ReceptionPage').then((m) => ({ default: m.ReceptionPage })));
const KitchenPage = lazy(() => import('@/features/kitchen/KitchenPage').then((m) => ({ default: m.KitchenPage })));
const AdminPage = lazy(() => import('@/features/admin/AdminPage').then((m) => ({ default: m.AdminPage })));
const PrintQrPage = lazy(() => import('@/features/admin/TablesAdmin').then((m) => ({ default: m.PrintQrPage })));
const DesignSystemPage = lazy(() => import('@/features/design/DesignSystemPage').then((m) => ({ default: m.DesignSystemPage })));

const load = (element: ReactNode) => <Suspense fallback={<FullPageSpinner />}>{element}</Suspense>;

const routes = [
  {
    element: <CustomerLayout />,
    children: [
      { path: '/', element: <LandingPage /> },
      { path: '/t/:tableToken', element: <TableEntryPage /> },
      { path: '/menu', element: <MenuPage /> },
      { path: '/menu/:categoryId', element: <MenuPage /> },
      { path: '/item/:itemId', element: <ItemPage /> },
      { path: '/cart', element: <CartPage /> },
      { path: '/checkout', element: <CheckoutPage /> },
      { path: '/order/:orderId', element: <OrderStatusPage /> },
      { path: '/orders', element: <MyOrdersPage /> },
      { path: '/request-bill', element: <RequestBillPage /> },
      { path: '/request-help', element: <RequestHelpPage /> },
    ],
  },
  { path: '/design-system', element: load(<DesignSystemPage />) },
  { path: '/staff', element: <Navigate to="/staff/login" replace /> },
  { path: '/staff/login', element: load(<StaffLoginPage />) },
  { path: '/reception', element: load(<RequireRole roles={['ADMIN', 'RECEPTION']}><ReceptionPage /></RequireRole>) },
  { path: '/kitchen', element: load(<RequireRole roles={['ADMIN', 'RECEPTION', 'KITCHEN']}><KitchenPage /></RequireRole>) },
  { path: '/admin/print-qr', element: load(<RequireRole roles={['ADMIN']}><PrintQrPage /></RequireRole>) },
  { path: '/admin/*', element: load(<RequireRole roles={['ADMIN']}><AdminPage /></RequireRole>) },
  { path: '*', element: <EmptyState title="Page not found" action={<a className="btn-secondary" href="/">Go home</a>} /> },
];

export const router = createBrowserRouter(routes.map((route) => ({ ...route, errorElement: <RouteError /> })));
