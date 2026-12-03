import { createContext, useContext } from 'react';
import type { User } from 'firebase/auth';
import type { CafeSettings, PublicMenu, StaffUser } from '@/types/models';
import type { MenuLookup } from '@/utils/pricing';

export interface MenuContextValue {
  menu: PublicMenu | null;
  lookup: MenuLookup | null;
  loading: boolean;
  error: string | null;
}

export const MenuContext = createContext<MenuContextValue>({ menu: null, lookup: null, loading: true, error: null });
export const useMenu = () => useContext(MenuContext);

export const DEFAULT_SETTINGS: CafeSettings = {
  cafeName: 'The Green Cup Cafe',
  address: 'Budharaja, Sambalpur, Odisha',
  phone: '',
  instagram: '',
  taxEnabled: false,
  taxRateBasisPoints: 0,
  currency: 'INR',
  acceptingOrders: true,
};

export const SettingsContext = createContext<CafeSettings>(DEFAULT_SETTINGS);
export const useSettings = () => useContext(SettingsContext);

export interface SessionContextValue {
  user: User | null;
  staff: StaffUser | null;
  loading: boolean;
  refreshStaff: () => Promise<void>;
}

export const SessionContext = createContext<SessionContextValue>({
  user: null,
  staff: null,
  loading: true,
  refreshStaff: async () => {},
});
export const useSession = () => useContext(SessionContext);

/** Effective tax rate in basis points (0 when tax is disabled). */
export function taxRate(settings: CafeSettings): number {
  return settings.taxEnabled ? settings.taxRateBasisPoints : 0;
}
