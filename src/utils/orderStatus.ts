import type { OrderStatus, StaffRole } from '@/types/models';

/** Happy-path order shown in the customer timeline. */
export const STATUS_FLOW: OrderStatus[] = ['PLACED', 'ACCEPTED', 'PREPARING', 'READY', 'SERVED'];

export const STATUS_LABEL: Record<OrderStatus, string> = {
  PLACED: 'Placed',
  ACCEPTED: 'Accepted',
  PREPARING: 'Preparing',
  READY: 'Ready',
  SERVED: 'Served',
  REJECTED: 'Rejected',
  CANCELLED: 'Cancelled',
};

export const CUSTOMER_STATUS_TEXT: Record<OrderStatus, string> = {
  PLACED: 'Waiting for the counter to confirm your order',
  ACCEPTED: 'Confirmed — sent to the kitchen',
  PREPARING: 'The kitchen is preparing your order',
  READY: 'Ready — it will be at your table shortly',
  SERVED: 'Served. Enjoy!',
  REJECTED: 'The counter could not accept this order',
  CANCELLED: 'This order was cancelled',
};

/**
 * Allowed transitions per role. Mirrors `firestore.rules` — keep the two in sync
 * (tests/rules covers the rules side, orderStatus.test.ts this side).
 */
const TRANSITIONS: Record<StaffRole, Partial<Record<OrderStatus, OrderStatus[]>>> = {
  RECEPTION: {
    PLACED: ['ACCEPTED', 'REJECTED'],
    ACCEPTED: ['PREPARING', 'CANCELLED'],
    PREPARING: ['READY', 'CANCELLED'],
    READY: ['SERVED', 'CANCELLED'],
    // Walk-out: only offered (and only allowed by rules) when nothing was paid.
    SERVED: ['CANCELLED'],
  },
  KITCHEN: {
    ACCEPTED: ['PREPARING'],
    PREPARING: ['READY'],
  },
  ADMIN: {
    PLACED: ['ACCEPTED', 'REJECTED', 'CANCELLED'],
    ACCEPTED: ['PREPARING', 'CANCELLED'],
    PREPARING: ['READY', 'CANCELLED'],
    READY: ['SERVED', 'CANCELLED'],
    SERVED: ['CANCELLED'],
  },
};

export function canTransition(role: StaffRole, from: OrderStatus, to: OrderStatus): boolean {
  return TRANSITIONS[role][from]?.includes(to) ?? false;
}

export function isTerminal(status: OrderStatus): boolean {
  return status === 'SERVED' || status === 'REJECTED' || status === 'CANCELLED';
}
