import { describe, expect, it } from 'vitest';
import { canTransition } from './orderStatus';

describe('canTransition', () => {
  it.each([
    ['RECEPTION', 'PLACED', 'ACCEPTED', true],
    ['RECEPTION', 'PLACED', 'REJECTED', true],
    ['RECEPTION', 'ACCEPTED', 'READY', true],
    ['RECEPTION', 'ACCEPTED', 'PREPARING', false],
    ['RECEPTION', 'READY', 'SERVED', true],
    ['RECEPTION', 'SERVED', 'CANCELLED', true],
    ['RECEPTION', 'SERVED', 'PLACED', false],
    ['RECEPTION', 'PLACED', 'SERVED', false],
    ['KITCHEN', 'ACCEPTED', 'READY', false],
    ['ADMIN', 'PLACED', 'CANCELLED', true],
  ] as const)('%s: %s → %s = %s', (role, from, to, expected) => {
    expect(canTransition(role, from, to)).toBe(expected);
  });
});
