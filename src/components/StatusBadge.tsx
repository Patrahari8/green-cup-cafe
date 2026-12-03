import type { OrderStatus, PaymentStatus } from '@/types/models';
import { STATUS_LABEL } from '@/utils/orderStatus';

const ORDER_TONE: Record<OrderStatus, string> = {
  PLACED: 'bg-amber-tint text-amber',
  ACCEPTED: 'bg-green-tint text-green-deep',
  PREPARING: 'bg-green-tint text-green-deep',
  READY: 'bg-green text-white',
  SERVED: 'bg-ink/8 text-ink-soft',
  REJECTED: 'bg-danger-tint text-danger',
  CANCELLED: 'bg-danger-tint text-danger',
};

const PAYMENT_TONE: Record<PaymentStatus, string> = {
  UNPAID: 'bg-amber-tint text-amber',
  PARTIALLY_PAID: 'bg-amber-tint text-amber',
  PAID: 'bg-green-tint text-green-deep',
  REFUNDED: 'bg-ink/8 text-ink-soft',
};

const PAYMENT_LABEL: Record<PaymentStatus, string> = {
  UNPAID: 'Unpaid',
  PARTIALLY_PAID: 'Part paid',
  PAID: 'Paid',
  REFUNDED: 'Refunded',
};

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return <span className={`chip ${ORDER_TONE[status]}`}>{STATUS_LABEL[status]}</span>;
}

export function PaymentBadge({ status }: { status: PaymentStatus }) {
  return <span className={`chip ${PAYMENT_TONE[status]}`}>{PAYMENT_LABEL[status]}</span>;
}
