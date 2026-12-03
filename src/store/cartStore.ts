import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { TableContext } from '@/services/customerService';
import { newDocumentId, newOrderRef } from '@/utils/random';

export interface CartLine {
  key: string;
  itemId: string;
  optionIds: string[];
  quantity: number;
}

export const MAX_QUANTITY_PER_LINE = 20;
/** Matches firestore.rules validItems (20 lines × max 4 choices). */
export const MAX_LINES = 20;
export const MAX_OPTIONS_PER_LINE = 4;

export function lineKey(itemId: string, optionIds: string[]): string {
  return [itemId, ...[...optionIds].sort()].join('|');
}

interface PendingCheckout {
  orderId: string;
  orderRef: string;
}

interface CartState {
  table: TableContext | null;
  lines: CartLine[];
  customerName: string;
  customerNote: string;
  /** Kept across retries so a double tap / flaky network can never create two orders. */
  pendingCheckout: PendingCheckout | null;
  setTable: (table: TableContext) => void;
  clearTable: () => void;
  add: (itemId: string, optionIds: string[], quantity?: number) => void;
  setQuantity: (key: string, quantity: number) => void;
  remove: (key: string) => void;
  setCustomerName: (name: string) => void;
  setCustomerNote: (note: string) => void;
  beginCheckout: () => PendingCheckout;
  completeCheckout: () => void;
  clear: () => void;
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      table: null,
      lines: [],
      customerName: '',
      customerNote: '',
      pendingCheckout: null,

      setTable: (table) =>
        set((state) =>
          // A different table means a different visit: drop the old cart.
          state.table?.tableId === table.tableId
            ? { table }
            : { table, lines: [], customerNote: '', pendingCheckout: null },
        ),

      clearTable: () => set({ table: null, lines: [], pendingCheckout: null }),

      add: (itemId, optionIds, quantity = 1) =>
        set((state) => {
          const key = lineKey(itemId, optionIds);
          const existing = state.lines.find((line) => line.key === key);
          if (existing) {
            return {
              pendingCheckout: null,
              lines: state.lines.map((line) =>
                line.key === key
                  ? { ...line, quantity: Math.min(MAX_QUANTITY_PER_LINE, line.quantity + quantity) }
                  : line,
              ),
            };
          }
          if (state.lines.length >= MAX_LINES) return state;
          return {
            pendingCheckout: null,
            lines: [...state.lines, { key, itemId, optionIds, quantity: Math.min(MAX_QUANTITY_PER_LINE, quantity) }],
          };
        }),

      setQuantity: (key, quantity) =>
        set((state) => ({
          pendingCheckout: null,
          lines:
            quantity <= 0
              ? state.lines.filter((line) => line.key !== key)
              : state.lines.map((line) =>
                  line.key === key ? { ...line, quantity: Math.min(MAX_QUANTITY_PER_LINE, quantity) } : line,
                ),
        })),

      remove: (key) => set((state) => ({ pendingCheckout: null, lines: state.lines.filter((l) => l.key !== key) })),
      setCustomerName: (customerName) => set({ customerName }),
      setCustomerNote: (customerNote) => set({ customerNote }),

      beginCheckout: () => {
        const existing = get().pendingCheckout;
        // Refs saved by an older version ("T1-XXXX") would be denied by the rules.
        if (existing && /^GC-[A-Z2-9]{4}$/.test(existing.orderRef)) return existing;
        const pending = { orderId: newDocumentId(), orderRef: newOrderRef() };
        set({ pendingCheckout: pending });
        return pending;
      },
      completeCheckout: () => set({ lines: [], customerNote: '', pendingCheckout: null }),
      clear: () => set({ lines: [], pendingCheckout: null }),
    }),
    {
      name: 'gcc-cart',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        table: state.table,
        lines: state.lines,
        customerName: state.customerName,
        customerNote: state.customerNote,
        pendingCheckout: state.pendingCheckout,
      }),
    },
  ),
);

export function cartCount(lines: CartLine[]): number {
  return lines.reduce((sum, line) => sum + line.quantity, 0);
}
