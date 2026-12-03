import { describe, expect, it } from 'vitest';
import { buildMenuLookup, paymentStatusFor, validateSelection, verifyOrderLines } from './pricing';
import type { CustomisationGroup, CustomisationOption, MenuItem } from '@/types/models';

const item = (overrides: Partial<MenuItem>): MenuItem => ({
  id: 'cappuccino',
  name: 'Cappuccino',
  description: '',
  categoryId: 'hot-beverages',
  pricePaise: 5000,
  imagePath: '',
  isVegetarian: true,
  available: true,
  sortOrder: 1,
  customisationGroupIds: [],
  ...overrides,
});

const group: CustomisationGroup = {
  id: 'milk', name: 'Milk', required: true, minSelections: 1, maxSelections: 1, optionIds: ['oat', 'regular'], active: true,
};
const options: CustomisationOption[] = [
  { id: 'oat', groupId: 'milk', name: 'Oat milk', additionalPricePaise: 2000, active: true },
  { id: 'regular', groupId: 'milk', name: 'Regular', additionalPricePaise: 0, active: true },
];

describe('verifyOrderLines', () => {
  const lookup = buildMenuLookup({
    items: [item({}), item({ id: 'latte', name: 'Cafe Latte', customisationGroupIds: ['milk'] }), item({ id: 'mocha', name: 'Cafe Mocha', available: false })],
    groups: [group],
    options,
  });

  it('prices from the current menu, not from anything the customer sent', () => {
    const result = verifyOrderLines(
      [{ itemId: 'cappuccino', quantity: 2, optionIds: [] }, { itemId: 'latte', quantity: 1, optionIds: ['oat'] }],
      lookup,
      0,
    );
    expect(result.issues).toEqual([]);
    expect(result.lines.map((l) => l.lineTotalPaise)).toEqual([10000, 7000]);
    expect(result.subtotalPaise).toBe(17000);
    expect(result.totalPaise).toBe(17000);
  });

  it('applies tax in basis points with half-up rounding', () => {
    const result = verifyOrderLines([{ itemId: 'cappuccino', quantity: 1, optionIds: [] }], lookup, 250);
    expect(result.taxPaise).toBe(125);
    expect(result.totalPaise).toBe(5125);
  });

  it('flags unknown items, unavailable items, bad quantities and foreign options', () => {
    const result = verifyOrderLines(
      [
        { itemId: 'ghost', quantity: 1, optionIds: [] },
        { itemId: 'mocha', quantity: 1, optionIds: [] },
        { itemId: 'cappuccino', quantity: 99, optionIds: ['oat'] },
      ],
      lookup,
      0,
    );
    const messages = result.issues.map((i) => i.message).join(' | ');
    expect(messages).toContain('no longer exists');
    expect(messages).toContain('unavailable');
    expect(messages).toContain('invalid quantity');
    expect(messages).toContain('unknown or inactive option');
  });

  it('enforces required customisation groups', () => {
    const latte = lookup.items.get('latte')!;
    expect(validateSelection(latte, [], lookup)).toContain('at least 1');
    expect(validateSelection(latte, ['oat', 'regular'], lookup)).toContain('at most 1');
    expect(validateSelection(latte, ['oat'], lookup)).toBeNull();
  });
});

describe('paymentStatusFor', () => {
  it.each([
    [10000, 0, 'UNPAID'],
    [10000, 4000, 'PARTIALLY_PAID'],
    [10000, 10000, 'PAID'],
    [10000, 12000, 'PAID'],
  ])('total %i paid %i → %s', (total, paid, expected) => {
    expect(paymentStatusFor(total, paid)).toBe(expected);
  });
});
