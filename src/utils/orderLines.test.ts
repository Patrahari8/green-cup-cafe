import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { LINES_PATTERN, RULES_LINES_REGEX, parseLines, serializeLines } from './orderLines';
import { sanitizeLines } from './pricing';

describe('order line string format', () => {
  const lines = [
    { itemId: 'cappuccino', quantity: 2, optionIds: ['milk-oat', 'extra-shot'] },
    { itemId: 'nachos', quantity: 1, optionIds: [] },
  ];

  it('round-trips', () => {
    const text = serializeLines(lines);
    expect(text).toBe('cappuccino*2:milk-oat,extra-shot;nachos*1');
    expect(parseLines(text)).toEqual(lines);
  });

  it('matches the rules pattern for real orders, including the largest allowed', () => {
    expect(LINES_PATTERN.test(serializeLines(lines))).toBe(true);
    const biggest = Array.from({ length: 20 }, (_, i) => ({ itemId: `item-${i}`, quantity: 20, optionIds: ['a', 'b', 'c', 'd'] }));
    expect(LINES_PATTERN.test(serializeLines(biggest))).toBe(true);
  });

  it.each([
    ['empty', ''],
    ['21 lines', Array.from({ length: 21 }, () => 'x*1').join(';')],
    ['quantity 0', 'x*0'],
    ['quantity 21', 'x*21'],
    ['upper case / injection', 'X*1'],
    ['price smuggled in', 'x*1;price=1'],
  ])('rejects %s', (_label, text) => {
    expect(LINES_PATTERN.test(text)).toBe(false);
  });

  it('sanitizeLines reads the string form and drops garbage', () => {
    expect(sanitizeLines('nachos*2;bad;chilla*1:x')).toEqual([
      { itemId: 'nachos', quantity: 2, optionIds: [] },
      { itemId: 'chilla', quantity: 1, optionIds: ['x'] },
    ]);
  });
});

describe('rules parity', () => {
  it('firestore.rules uses exactly the same regex as the client', () => {
    const rules = readFileSync('firestore.rules', 'utf8');
    expect(rules).toContain(`items.matches('${RULES_LINES_REGEX}')`);
  });

  it('the regex has no nested {n,m} counts (production RE2 rejects them)', () => {
    expect(RULES_LINES_REGEX).not.toMatch(/\{\d+,\d+\}/);
  });
});
