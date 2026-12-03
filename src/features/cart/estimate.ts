import type { CartLine } from '@/store/cartStore';
import { unitPricePaise, type MenuLookup } from '@/utils/pricing';

/** Customer-side estimate for display only — reception confirms the real total. */
export function estimateCart(lines: CartLine[], lookup: MenuLookup) {
  let totalPaise = 0;
  const priced = lines.map((line) => {
    const item = lookup.items.get(line.itemId);
    const unit = item ? unitPricePaise(item, line.optionIds, lookup) : 0;
    totalPaise += unit * line.quantity;
    return { line, item, unit, lineTotal: unit * line.quantity };
  });
  return { priced, totalPaise };
}
