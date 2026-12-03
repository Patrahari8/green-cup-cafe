import type { Order, Payment, PaymentMethod } from '@/types/models';

export interface ItemSales {
  itemId: string;
  name: string;
  quantity: number;
  salesPaise: number;
}

export interface DailyReport {
  totalOrders: number;
  acceptedOrders: number;
  rejectedOrders: number;
  cancelledOrders: number;
  pendingOrders: number;
  /** Value of verified orders that went ahead (not rejected/cancelled). */
  grossSalesPaise: number;
  /** Money actually collected minus refunds, by payments recorded in the range. */
  collectedPaise: number;
  /** Verified order value still unpaid for orders in the range. */
  outstandingPaise: number;
  byMethod: Record<PaymentMethod, number>;
  items: ItemSales[];
}

const COUNTED = new Set(['ACCEPTED', 'PREPARING', 'READY', 'SERVED']);

/**
 * Report numbers come only from staff-verified fields (verified totals,
 * recorded payments) — never from what a customer submitted.
 */
export function buildReport(orders: Order[], payments: Payment[]): DailyReport {
  const byMethod: Record<PaymentMethod, number> = { CASH: 0, UPI: 0, CARD: 0 };
  let collectedPaise = 0;
  for (const payment of payments) {
    const signed = payment.status === 'REFUNDED' ? -payment.amountPaise : payment.amountPaise;
    byMethod[payment.method] += signed;
    collectedPaise += signed;
  }

  const itemMap = new Map<string, ItemSales>();
  let grossSalesPaise = 0;
  let outstandingPaise = 0;
  for (const order of orders) {
    if (!COUNTED.has(order.status) || order.verifiedTotalPaise === null) continue;
    grossSalesPaise += order.verifiedTotalPaise;
    outstandingPaise += Math.max(0, order.verifiedTotalPaise - order.paidPaise);
    for (const line of order.verifiedItems ?? []) {
      const entry = itemMap.get(line.itemId) ?? { itemId: line.itemId, name: line.name, quantity: 0, salesPaise: 0 };
      entry.quantity += line.quantity;
      entry.salesPaise += line.lineTotalPaise;
      itemMap.set(line.itemId, entry);
    }
  }

  const count = (status: string) => orders.filter((o) => o.status === status).length;
  return {
    totalOrders: orders.length,
    acceptedOrders: orders.filter((o) => COUNTED.has(o.status)).length,
    rejectedOrders: count('REJECTED'),
    cancelledOrders: count('CANCELLED'),
    pendingOrders: count('PLACED'),
    grossSalesPaise,
    collectedPaise,
    outstandingPaise,
    byMethod,
    items: [...itemMap.values()].sort((a, b) => b.salesPaise - a.salesPaise),
  };
}

function csvCell(value: string | number): string {
  const text = String(value);
  // Neutralise spreadsheet formula injection from free-text fields.
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

export function toCsv(rows: (string | number)[][]): string {
  return rows.map((row) => row.map(csvCell).join(',')).join('\n');
}
