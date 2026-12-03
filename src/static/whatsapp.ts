import type { CartLine } from '@/store/cartStore';
import type { MenuLookup } from '@/utils/pricing';
import { unitPricePaise } from '@/utils/pricing';
import { formatPaise } from '@/utils/money';

export interface WhatsAppOrder {
  tableLabel: string | null;
  customerName: string;
  customerNote: string;
  lines: CartLine[];
}

/** Plain-text order the customer sends to the cafe on WhatsApp. */
export function buildOrderMessage(order: WhatsAppOrder, lookup: MenuLookup): { text: string; totalPaise: number } {
  let totalPaise = 0;
  const rows = order.lines.flatMap((line) => {
    const item = lookup.items.get(line.itemId);
    if (!item) return [];
    const lineTotal = unitPricePaise(item, line.optionIds, lookup) * line.quantity;
    totalPaise += lineTotal;
    return [`• ${line.quantity} × ${item.name} — ${formatPaise(lineTotal)}`];
  });

  const header = [
    'Hello Green Cup Cafe! I’d like to order:',
    order.tableLabel ? `📍 ${order.tableLabel}` : '📍 Table: (not scanned)',
    order.customerName.trim() ? `👤 ${order.customerName.trim()}` : null,
  ].filter(Boolean);

  const text = [
    ...header,
    '',
    ...rows,
    '',
    `Total (as per menu): ${formatPaise(totalPaise)}`,
    order.customerNote.trim() ? `📝 Note: ${order.customerNote.trim()}` : null,
    '',
    'I’ll pay at the counter. Thank you!',
  ]
    .filter((row) => row !== null)
    .join('\n');
  return { text, totalPaise };
}

export function whatsappLink(phoneInternational: string, text: string): string {
  return `https://wa.me/${phoneInternational}?text=${encodeURIComponent(text)}`;
}
