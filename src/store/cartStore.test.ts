import { beforeEach, describe, expect, it } from 'vitest';
import { cartCount, lineKey, MAX_QUANTITY_PER_LINE, useCartStore } from './cartStore';

const table = { token: 'a'.repeat(24), tableId: 't1', tableNumber: 4, label: 'Table 4', active: true };

describe('cartStore', () => {
  beforeEach(() => {
    localStorage.clear();
    useCartStore.setState({ table: null, lines: [], customerName: '', customerNote: '', pendingCheckout: null });
  });

  it('merges the same item with the same options into one line', () => {
    const { add } = useCartStore.getState();
    add('cappuccino', ['b', 'a']);
    add('cappuccino', ['a', 'b'], 2);
    const { lines } = useCartStore.getState();
    expect(lines).toHaveLength(1);
    expect(lines[0]?.quantity).toBe(3);
    expect(lines[0]?.key).toBe(lineKey('cappuccino', ['a', 'b']));
  });

  it('caps quantity per line', () => {
    useCartStore.getState().add('nachos', [], 50);
    expect(useCartStore.getState().lines[0]?.quantity).toBe(MAX_QUANTITY_PER_LINE);
  });

  it('removes a line when quantity drops to zero', () => {
    const { add } = useCartStore.getState();
    add('nachos', []);
    const key = useCartStore.getState().lines[0]!.key;
    useCartStore.getState().setQuantity(key, 0);
    expect(useCartStore.getState().lines).toHaveLength(0);
  });

  it('reuses the same pending order id across checkout retries', () => {
    useCartStore.getState().setTable(table);
    useCartStore.getState().add('nachos', []);
    const first = useCartStore.getState().beginCheckout();
    const second = useCartStore.getState().beginCheckout();
    expect(second).toEqual(first);
    expect(first.orderRef.startsWith('T4-')).toBe(true);
  });

  it('starts a new checkout id when the cart changes', () => {
    useCartStore.getState().add('nachos', []);
    const first = useCartStore.getState().beginCheckout();
    useCartStore.getState().add('chilla', []);
    expect(useCartStore.getState().beginCheckout().orderId).not.toBe(first.orderId);
  });

  it('clears the cart when the customer scans a different table', () => {
    useCartStore.getState().setTable(table);
    useCartStore.getState().add('nachos', []);
    useCartStore.getState().setTable({ ...table, tableId: 't2', tableNumber: 5 });
    expect(cartCount(useCartStore.getState().lines)).toBe(0);
  });
});
