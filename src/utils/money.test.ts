import { describe, expect, it } from 'vitest';
import { formatPaise, rupeesToPaise } from './money';

describe('money', () => {
  it('formats paise as rupees', () => {
    expect(formatPaise(5000)).toBe('₹50');
    expect(formatPaise(12550)).toBe('₹125.50');
  });
  it.each([
    ['125.5', 12550],
    ['80', 8000],
    ['0.05', 5],
    ['12.345', null],
    ['-4', null],
    ['abc', null],
  ])('parses %s', (input, expected) => {
    expect(rupeesToPaise(input)).toBe(expected);
  });
});
