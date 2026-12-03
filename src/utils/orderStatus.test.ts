import { describe, expect, it } from 'vitest';
import { canTransition } from './orderStatus';

describe('canTransition', () => {
  it.each([
    ['RECEPTION', 'PLACED', 'ACCEPTED', true],
    ['RECEPTION', 'PLACED', 'REJECTED', true],
    ['RECEPTION', 'READY', 'SERVED', true],
    ['RECEPTION', 'SERVED', 'PLACED', false],
    ['KITCHEN', 'ACCEPTED', 'PREPARING', true],
    ['KITCHEN', 'PREPARING', 'READY', true],
    ['KITCHEN', 'PLACED', 'ACCEPTED', false],
    ['KITCHEN', 'READY', 'SERVED', false],
    ['KITCHEN', 'ACCEPTED', 'CANCELLED', false],
    ['ADMIN', 'PLACED', 'CANCELLED', true],
  ] as const)('%s: %s → %s = %s', (role, from, to, expected) => {
    expect(canTransition(role, from, to)).toBe(expected);
  });
});
