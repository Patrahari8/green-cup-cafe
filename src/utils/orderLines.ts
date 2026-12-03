import type { OrderLineRequest } from '@/types/models';

/**
 * Order lines are stored in Firestore as ONE compact string so the security
 * rules can validate the whole order with a single regex (Firestore stops
 * evaluating after 1,000 expressions, which per-line map checks blew through).
 *
 *   "cappuccino*2:milk-oat,extra-shot;nachos*1"
 *    itemId * quantity [: optionId,optionId…]  ; next line
 *
 * Ids are slugs ([a-z0-9-]), quantity 1–20, ≤20 lines (rules); ≤4 options per line is a
 * client cap (cart + validateSelection) — reception re-verifies every line anyway.
 */
/** Exactly the regex in firestore.rules `validItems` (orderLines.test.ts checks they match). */
export const RULES_LINES_REGEX = '^[a-z0-9-]+[*]([1-9]|1[0-9]|20)(:[a-z0-9,-]+)?(;[a-z0-9-]+[*]([1-9]|1[0-9]|20)(:[a-z0-9,-]+)?)*$';
const LINES_REGEX = new RegExp(RULES_LINES_REGEX);
export const MAX_LINES = 20;

/** Same acceptance as the rules: pattern + ≤20 lines + size cap. */
export const LINES_PATTERN = {
  test: (text: string) => text.length <= MAX_LINES_STRING && LINES_REGEX.test(text) && text.split(';').length <= MAX_LINES,
};
export const MAX_LINES_STRING = 4000;

export function serializeLines(lines: OrderLineRequest[]): string {
  return lines
    .map((line) => `${line.itemId}*${line.quantity}${line.optionIds.length ? `:${line.optionIds.join(',')}` : ''}`)
    .join(';');
}

/** Parses stored lines; anything malformed is dropped rather than crashing a screen. */
export function parseLines(raw: string): OrderLineRequest[] {
  return raw.split(';').flatMap((part) => {
    const match = /^([a-z0-9-]{1,80})\*(\d{1,2})(?::(.*))?$/.exec(part);
    if (!match) return [];
    const quantity = Number(match[2]);
    if (quantity < 1 || quantity > 20) return [];
    return [{ itemId: match[1]!, quantity, optionIds: (match[3] ?? '').split(',').filter(Boolean) }];
  });
}
