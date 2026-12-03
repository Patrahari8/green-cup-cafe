import type { OrderStatus, StaffRole } from '@/types/models';

/**
 * Happy path shown to the customer. Two screens only (customer + reception):
 * reception confirms an order and tells the chef directly, then marks it ready.
 * PREPARING is legacy (older orders) and no longer set.
 */
export const STATUS_FLOW: OrderStatus[] = ['PLACED', 'ACCEPTED', 'READY', 'SERVED'];

export const STATUS_LABEL: Record<OrderStatus, string> = {
  PLACED: 'Placed',
  ACCEPTED: 'Confirmed',
  PREPARING: 'Preparing',
  READY: 'Ready',
  SERVED: 'Served',
  REJECTED: 'Rejected',
  CANCELLED: 'Cancelled',
};

export const CUSTOMER_STATUS_TEXT: Record<OrderStatus, string> = {
  PLACED: 'Waiting for the counter to confirm your order',
  ACCEPTED: 'Confirmed — your order is being made',
  PREPARING: 'Your order is being made',
  READY: 'Ready — we’ll call your name',
  SERVED: 'Served. Enjoy!',
  REJECTED: 'The counter could not accept this order',
  CANCELLED: 'This order was cancelled',
};

const FRONT_DESK: Partial<Record<OrderStatus, OrderStatus[]>> = {
  PLACED: ['ACCEPTED', 'REJECTED'],
  ACCEPTED: ['READY', 'CANCELLED'],
  PREPARING: ['READY', 'CANCELLED'],
  READY: ['SERVED', 'CANCELLED'],
  // Walk-out: only offered (and only allowed by rules) when nothing was paid.
  SERVED: ['CANCELLED'],
};

/**
 * Allowed transitions per role. Mirrors `firestore.rules` — keep the two in sync
 * (tests/rules covers the rules side, orderStatus.test.ts this side).
 * KITCHEN is a legacy role with no order actions (there is no kitchen screen).
 */
const TRANSITIONS: Record<StaffRole, Partial<Record<OrderStatus, OrderStatus[]>>> = {
  RECEPTION: FRONT_DESK,
  KITCHEN: {},
  ADMIN: { ...FRONT_DESK, PLACED: ['ACCEPTED', 'REJECTED', 'CANCELLED'] },
};

export function canTransition(role: StaffRole, from: OrderStatus, to: OrderStatus): boolean {
  return TRANSITIONS[role][from]?.includes(to) ?? false;
}

export function isTerminal(status: OrderStatus): boolean {
  return status === 'SERVED' || status === 'REJECTED' || status === 'CANCELLED';
}
