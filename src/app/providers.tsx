import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { onSnapshot } from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { refs } from '@/firebase/collections';
import { watchPublicMenu } from '@/services/menuService';
import { loadStaffProfile, watchAuth } from '@/services/authService';
import { buildMenuLookup } from '@/utils/pricing';
import type { CafeSettings, PublicMenu, StaffUser } from '@/types/models';
import { DEFAULT_SETTINGS, MenuContext, SessionContext, SettingsContext } from './contexts';

export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [staff, setStaff] = useState<StaffUser | null>(null);
  const [loading, setLoading] = useState(true);

  const resolveStaff = useCallback(async (nextUser: User | null) => {
    if (!nextUser || nextUser.isAnonymous) return null;
    try {
      return await loadStaffProfile(nextUser.uid);
    } catch {
      return null;
    }
  }, []);

  useEffect(
    () =>
      watchAuth(async (nextUser) => {
        setLoading(true);
        setUser(nextUser);
        setStaff(await resolveStaff(nextUser));
        setLoading(false);
      }),
    [resolveStaff],
  );

  const refreshStaff = useCallback(async () => setStaff(await resolveStaff(user)), [resolveStaff, user]);
  const value = useMemo(() => ({ user, staff, loading, refreshStaff }), [user, staff, loading, refreshStaff]);
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

/** One listener on the compiled public menu, shared by every customer screen. */
export function MenuProvider({ children }: { children: ReactNode }) {
  const [menu, setMenu] = useState<PublicMenu | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(
    () =>
      watchPublicMenu(
        (next) => {
          setMenu(next);
          setError(null);
          setLoading(false);
        },
        (failure) => {
          setError(failure.message);
          setLoading(false);
        },
      ),
    [],
  );

  const value = useMemo(
    () => ({ menu, lookup: menu ? buildMenuLookup(menu) : null, loading, error }),
    [menu, loading, error],
  );
  return <MenuContext.Provider value={value}>{children}</MenuContext.Provider>;
}

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<CafeSettings>(DEFAULT_SETTINGS);
  useEffect(
    () =>
      onSnapshot(
        refs.settings(),
        (snapshot) => snapshot.exists() && setSettings({ ...DEFAULT_SETTINGS, ...snapshot.data() }),
        () => undefined,
      ),
    [],
  );
  return <SettingsContext.Provider value={settings}>{children}</SettingsContext.Provider>;
}
