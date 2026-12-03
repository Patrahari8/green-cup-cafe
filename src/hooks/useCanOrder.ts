import { IS_STATIC } from '@/utils/appMode';
import { useCartStore } from '@/store/cartStore';

/**
 * Static site: one QR for the whole cafe — anyone on the menu can order (by name).
 * Firebase app: ordering needs a scanned table token.
 */
export function useCanOrder(): boolean {
  const table = useCartStore((state) => state.table);
  return IS_STATIC || Boolean(table);
}
