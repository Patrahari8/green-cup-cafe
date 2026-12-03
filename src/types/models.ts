// Firestore document shapes. Money is always integer paise (₹1 = 100 paise).
// Timestamps are Firestore `Timestamp` objects on read; we keep them as an
// opaque `TimestampLike` so UI code only ever calls `toMillis()`.

export interface TimestampLike {
  toMillis(): number;
}

export type StaffRole = 'ADMIN' | 'RECEPTION' | 'KITCHEN';

export interface StaffUser {
  uid: string;
  displayName: string;
  email: string;
  role: StaffRole;
  active: boolean;
  createdAt?: TimestampLike;
  updatedAt?: TimestampLike;
}

/** Private table record (staff only). */
export interface Table {
  id: string;
  tableNumber: number;
  label: string;
  /** Opaque random token printed in the QR code. Also the id of the public `tableTokens` doc. */
  token: string;
  active: boolean;
  /** The table's live session; set on first accepted order, cleared when the table is closed. */
  currentSessionId?: string | null;
  createdAt?: TimestampLike;
  updatedAt?: TimestampLike;
}

/** Public lookup doc `tableTokens/{token}` — the only table data a customer can read. */
export interface TableToken {
  tableId: string;
  tableNumber: number;
  label: string;
  active: boolean;
}

export interface Category {
  id: string;
  name: string;
  description: string;
  imagePath: string;
  sortOrder: number;
  active: boolean;
}

export interface MenuItem {
  id: string;
  name: string;
  description: string;
  categoryId: string;
  pricePaise: number;
  imagePath: string;
  /** null = not stated by the source menu. */
  isVegetarian: boolean | null;
  available: boolean;
  sortOrder: number;
  customisationGroupIds: string[];
}

export interface CustomisationGroup {
  id: string;
  name: string;
  required: boolean;
  minSelections: number;
  maxSelections: number;
  optionIds: string[];
  active: boolean;
}

export interface CustomisationOption {
  id: string;
  groupId: string;
  name: string;
  additionalPricePaise: number;
  active: boolean;
}

/**
 * `publicMenu/current` — a single compiled document customers read
 * (1 read per menu load instead of ~100). Rebuilt by the admin screen after
 * every menu change. The per-entity collections stay the source of truth.
 */
export interface PublicMenu {
  categories: Category[];
  items: MenuItem[];
  groups: CustomisationGroup[];
  options: CustomisationOption[];
  publishedAt?: TimestampLike;
}

export const ORDER_STATUSES = [
  'PLACED',
  'ACCEPTED',
  'PREPARING',
  'READY',
  'SERVED',
  'REJECTED',
  'CANCELLED',
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const PAYMENT_STATUSES = ['UNPAID', 'PARTIALLY_PAID', 'PAID', 'REFUNDED'] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const PAYMENT_METHODS = ['CASH', 'UPI', 'CARD'] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

/** What the customer submits — ids and quantities only, never prices. */
export interface OrderLineRequest {
  itemId: string;
  quantity: number;
  optionIds: string[];
}

/** Snapshot written by reception on accept; historic bills never change. */
export interface VerifiedOrderLine {
  itemId: string;
  name: string;
  quantity: number;
  unitPricePaise: number;
  options: { optionId: string; name: string; additionalPricePaise: number }[];
  lineTotalPaise: number;
}

export interface Order {
  id: string;
  /** Short human reference shown to customer and staff, e.g. "T4-K7Q2". */
  orderRef: string;
  tableId: string;
  tableToken: string;
  tableNumber: number;
  tableSessionId: string | null;
  customerUid: string;
  customerName: string;
  customerNote: string;
  items: OrderLineRequest[];
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  /** True while the order still needs staff attention (unserved or unpaid). */
  open: boolean;
  verifiedItems: VerifiedOrderLine[] | null;
  verifiedSubtotalPaise: number | null;
  verifiedTaxPaise: number | null;
  verifiedTotalPaise: number | null;
  paidPaise: number;
  /** Id of the payments doc written together with the latest paidPaise change. */
  lastPaymentId?: string;
  currency: 'INR';
  rejectReason: string | null;
  createdAt?: TimestampLike;
  acceptedAt?: TimestampLike | null;
  preparingAt?: TimestampLike | null;
  readyAt?: TimestampLike | null;
  servedAt?: TimestampLike | null;
  acceptedBy?: string | null;
  updatedAt?: TimestampLike;
}

export interface OrderStatusHistory {
  id: string;
  orderId: string;
  fromStatus: OrderStatus;
  toStatus: OrderStatus;
  changedBy: string;
  changedAt?: TimestampLike;
  note: string;
}

export interface Payment {
  id: string;
  orderId: string;
  tableId: string;
  amountPaise: number;
  method: PaymentMethod;
  status: 'RECEIVED' | 'REFUNDED';
  receivedBy: string;
  referenceNote: string;
  createdAt?: TimestampLike;
}

export type TableSessionStatus = 'OPEN' | 'BILL_REQUESTED' | 'CLOSED';

export interface TableSession {
  id: string;
  tableId: string;
  tableNumber: number;
  status: TableSessionStatus;
  openedAt?: TimestampLike;
  closedAt?: TimestampLike | null;
  openedBy: string;
  closedBy: string | null;
}

export type RequestStatus = 'OPEN' | 'RESOLVED';

export interface BillRequest {
  id: string;
  tableId: string;
  tableNumber: number;
  customerUid: string;
  customerName?: string;
  status: RequestStatus;
  createdAt?: TimestampLike;
  resolvedAt?: TimestampLike | null;
  resolvedBy?: string | null;
}

export interface AssistanceRequest {
  id: string;
  tableId: string;
  tableNumber: number;
  customerUid: string;
  customerName?: string;
  message: string;
  status: RequestStatus;
  createdAt?: TimestampLike;
  resolvedAt?: TimestampLike | null;
  resolvedBy?: string | null;
}

export interface CafeSettings {
  cafeName: string;
  address: string;
  phone: string;
  instagram: string;
  taxEnabled: boolean;
  /** 500 = 5.00%. Only used when taxEnabled. */
  taxRateBasisPoints: number;
  currency: 'INR';
  /** Customers may order only while this is true (e.g. close at night). */
  acceptingOrders: boolean;
}
