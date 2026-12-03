import { RouterProvider } from 'react-router';
import { Toaster } from '@/components/Toast';
import { MenuProvider, SessionProvider, SettingsProvider } from './providers';
import { router } from './router';

export function App() {
  return (
    <SessionProvider>
      <SettingsProvider>
        <MenuProvider>
          <RouterProvider router={router} />
          <Toaster />
        </MenuProvider>
      </SettingsProvider>
    </SessionProvider>
  );
}
