import type {
  CustomisationGroup,
  CustomisationOption,
  MenuItem,
  OrderLineRequest,
  VerifiedOrderLine,
} from '@/types/models';
import { parseLines } from './orderLines';

/**
 * Order lines come from guests. Rules check their shape, but never let one bad
 * document crash a staff screen: drop anything that isn't a well-formed line.
 */
export function sanitizeLines(raw: unknown): OrderLineRequest[] {
  if (typeof raw === 'string') return parseLines(raw);
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((line: unknown) => {
    if (!line || typeof line !== 'object') return [];
    const { itemId, quantity, options, optionIds } = line as Record<string, unknown>;
    if (typeof itemId !== 'string' || typeof quantity !== 'number') return [];
    // Legacy array lines (before the string format) may carry `options: "a,b"` or `optionIds: [...]`.
    const ids =
      typeof options === 'string'
        ? options.split(',').filter(Boolean)
        : Array.isArray(optionIds)
          ? optionIds.filter((id): id is string => typeof id === 'string')
          : [];
    return [{ itemId, quantity, optionIds: ids }];
  });
}

export interface MenuLookup {
  items: Map<string, MenuItem>;
  groups: Map<string, CustomisationGroup>;
  options: Map<string, CustomisationOption>;
}

export function buildMenuLookup(menu: {
  items: MenuItem[];
  groups: CustomisationGroup[];
  options: CustomisationOption[];
}): MenuLookup {
  return {
    items: new Map(menu.items.map((item) => [item.id, item])),
    groups: new Map(menu.groups.map((group) => [group.id, group])),
    options: new Map(menu.options.map((option) => [option.id, option])),
  };
}

/** Price of one unit of an item with the chosen options (client display only). */
export function unitPricePaise(item: MenuItem, optionIds: string[], lookup: MenuLookup): number {
  return optionIds.reduce(
    (sum, optionId) => sum + (lookup.options.get(optionId)?.additionalPricePaise ?? 0),
    item.pricePaise,
  );
}

/** Checks a customer's option choice against the item's groups (min/max/required). */
export function validateSelection(
  item: MenuItem,
  optionIds: string[],
  lookup: MenuLookup,
): string | null {
  if (optionIds.length > 4) return 'Choose at most 4 extras per item';
  for (const groupId of item.customisationGroupIds) {
    const group = lookup.groups.get(groupId);
    if (!group || !group.active) continue;
    const chosen = optionIds.filter((id) => lookup.options.get(id)?.groupId === groupId).length;
    const min = group.required ? Math.max(1, group.minSelections) : group.minSelections;
    if (chosen < min) return `Choose at least ${min} for “${group.name}”`;
    if (group.maxSelections > 0 && chosen > group.maxSelections)
      return `Choose at most ${group.maxSelections} for “${group.name}”`;
  }
  return null;
}

export interface VerificationIssue {
  itemId: string;
  message: string;
}

export interface VerificationResult {
  lines: VerifiedOrderLine[];
  subtotalPaise: number;
  taxPaise: number;
  totalPaise: number;
  issues: VerificationIssue[];
}

/**
 * Reception's authoritative pricing: re-prices a customer's submitted lines
 * against the CURRENT menu and flags anything unavailable or invalid.
 * This runs in the staff browser — a business control, not a tamper-proof server check.
 */
export function verifyOrderLines(
  requested: OrderLineRequest[],
  lookup: MenuLookup,
  taxRateBasisPoints: number,
): VerificationResult {
  const issues: VerificationIssue[] = [];
  const lines: VerifiedOrderLine[] = [];

  for (const line of requested) {
    const item = lookup.items.get(line.itemId);
    if (!item) {
      issues.push({ itemId: line.itemId, message: 'Item no longer exists on the menu' });
      continue;
    }
    if (!item.available) issues.push({ itemId: item.id, message: `${item.name} is marked unavailable` });
    if (!Number.isInteger(line.quantity) || line.quantity < 1 || line.quantity > 20)
      issues.push({ itemId: item.id, message: `${item.name}: invalid quantity ${line.quantity}` });

    const options = line.optionIds.flatMap((optionId) => {
      const option = lookup.options.get(optionId);
      const group = option ? lookup.groups.get(option.groupId) : undefined;
      const belongs = option && item.customisationGroupIds.includes(option.groupId);
      if (!option || !belongs || !option.active || !group?.active) {
        issues.push({ itemId: item.id, message: `${item.name}: unknown or inactive option` });
        return [];
      }
      return [{ optionId, name: option.name, additionalPricePaise: option.additionalPricePaise }];
    });
    const selectionError = validateSelection(item, line.optionIds, lookup);
    if (selectionError) issues.push({ itemId: item.id, message: `${item.name}: ${selectionError}` });

    const unit = item.pricePaise + options.reduce((sum, o) => sum + o.additionalPricePaise, 0);
    const quantity = Math.max(0, Math.min(20, Math.floor(line.quantity)));
    lines.push({
      itemId: item.id,
      name: item.name,
      quantity,
      unitPricePaise: item.pricePaise,
      options,
      lineTotalPaise: unit * quantity,
    });
  }

  const subtotalPaise = lines.reduce((sum, line) => sum + line.lineTotalPaise, 0);
  // Round half up to the nearest paisa.
  const taxPaise = Math.round((subtotalPaise * taxRateBasisPoints) / 10000);
  return { lines, subtotalPaise, taxPaise, totalPaise: subtotalPaise + taxPaise, issues };
}

/** Payment status implied by money received against the verified total. */
export function paymentStatusFor(totalPaise: number, paidPaise: number) {
  if (paidPaise <= 0) return 'UNPAID' as const;
  if (paidPaise < totalPaise) return 'PARTIALLY_PAID' as const;
  return 'PAID' as const;
}
