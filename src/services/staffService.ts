import {
  collection,
  doc,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  where,
  writeBatch,
  type WriteBatch,
} from 'firebase/firestore';
import { db } from '@/firebase/config';
import { COLLECTIONS, refs } from '@/firebase/collections';
import { paymentStatusFor, type VerificationResult } from '@/utils/pricing';
import type {
  AssistanceRequest,
  BillRequest,
  Order,
  OrderStatus,
  PaymentMethod,
} from '@/types/models';

type Unsubscribe = () => void;
type OnError = (error: Error) => void;

// ---------- realtime queues (smallest useful queries) ----------

/**
 * Reception board. Split into three bounded listeners so a flood of guest
 * orders can only fill the "New" column — orders staff have already touched
 * (in progress, to settle) can never be pushed out of view by it.
 */
export function watchIncomingOrders(onOrders: (orders: Order[]) => void, onError: OnError): Unsubscribe {
  const newest = query(refs.orders(), where('status', '==', 'PLACED'), orderBy('createdAt', 'desc'), limit(100));
  return onSnapshot(newest, (snapshot) => onOrders(snapshot.docs.map((d) => d.data()).reverse()), onError);
}

export function watchActiveOrders(onOrders: (orders: Order[]) => void, onError: OnError): Unsubscribe {
  const active = query(refs.orders(), where('status', 'in', ['ACCEPTED', 'PREPARING', 'READY']), orderBy('createdAt'), limit(200));
  return onSnapshot(active, (snapshot) => onOrders(snapshot.docs.map((d) => d.data())), onError);
}

/** Served-but-unpaid, and cancelled orders still holding money (awaiting refund). */
export function watchOrdersToSettle(onOrders: (orders: Order[]) => void, onError: OnError): Unsubscribe {
  const toSettle = query(
    refs.orders(),
    where('open', '==', true),
    where('status', 'in', ['SERVED', 'CANCELLED', 'REJECTED']),
    orderBy('createdAt'),
    limit(200),
  );
  return onSnapshot(toSettle, (snapshot) => onOrders(snapshot.docs.map((d) => d.data())), onError);
}

export function watchOpenBillRequests(onRequests: (requests: BillRequest[]) => void, onError: OnError): Unsubscribe {
  const openRequests = query(refs.billRequests(), where('status', '==', 'OPEN'), orderBy('createdAt', 'desc'), limit(50));
  return onSnapshot(openRequests, (snapshot) => onRequests(snapshot.docs.map((d) => d.data())), onError);
}

export function watchOpenAssistance(onRequests: (requests: AssistanceRequest[]) => void, onError: OnError): Unsubscribe {
  const openRequests = query(refs.assistanceRequests(), where('status', '==', 'OPEN'), orderBy('createdAt', 'desc'), limit(50));
  return onSnapshot(openRequests, (snapshot) => onRequests(snapshot.docs.map((d) => d.data())), onError);
}

// ---------- order transitions ----------

function historyEntry(orderId: string, from: OrderStatus, to: OrderStatus, staffUid: string, note: string) {
  return { orderId, fromStatus: from, toStatus: to, changedBy: staffUid, changedAt: serverTimestamp(), note: note.slice(0, 200) };
}

/** Audit row written in the same batch as the status change (rules check the pair). */
function addHistory(writer: WriteBatch, orderId: string, from: OrderStatus, to: OrderStatus, staffUid: string, note = '') {
  const ref = doc(collection(db, COLLECTIONS.orderStatusHistory));
  writer.set(ref, historyEntry(orderId, from, to, staffUid, note));
}

/** Accept: store the verified snapshot + totals (the price the customer pays). */
export async function acceptOrder(order: Order, verification: VerificationResult, staffUid: string): Promise<void> {
  const batch = writeBatch(db);
  batch.update(doc(db, COLLECTIONS.orders, order.id), {
    status: 'ACCEPTED',
    verifiedItems: verification.lines,
    verifiedSubtotalPaise: verification.subtotalPaise,
    verifiedTaxPaise: verification.taxPaise,
    verifiedTotalPaise: verification.totalPaise,
    acceptedAt: serverTimestamp(),
    acceptedBy: staffUid,
    updatedAt: serverTimestamp(),
  });
  addHistory(batch, order.id, order.status, 'ACCEPTED', staffUid);
  await batch.commit();
}

export async function rejectOrder(order: Order, reason: string, staffUid: string): Promise<void> {
  const batch = writeBatch(db);
  batch.update(doc(db, COLLECTIONS.orders, order.id), {
    status: 'REJECTED',
    rejectReason: reason.slice(0, 200),
    open: false,
    updatedAt: serverTimestamp(),
  });
  addHistory(batch, order.id, order.status, 'REJECTED', staffUid, reason);
  await batch.commit();
}

export async function cancelOrder(order: Order, reason: string, staffUid: string): Promise<void> {
  const batch = writeBatch(db);
  batch.update(doc(db, COLLECTIONS.orders, order.id), {
    status: 'CANCELLED',
    rejectReason: reason.slice(0, 200),
    // Keep it on the board while money is held, so the refund can be recorded.
    open: order.paidPaise > 0,
    updatedAt: serverTimestamp(),
  });
  addHistory(batch, order.id, order.status, 'CANCELLED', staffUid, reason);
  await batch.commit();
}

export async function markReady(order: Order, staffUid: string): Promise<void> {
  const batch = writeBatch(db);
  batch.update(doc(db, COLLECTIONS.orders, order.id), {
    status: 'READY',
    readyAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  addHistory(batch, order.id, order.status, 'READY', staffUid);
  await batch.commit();
}

export async function markServed(order: Order, staffUid: string): Promise<void> {
  const batch = writeBatch(db);
  batch.update(doc(db, COLLECTIONS.orders, order.id), {
    status: 'SERVED',
    servedAt: serverTimestamp(),
    // Stays on the board while anything is still due (a ₹0 order closes at once).
    open: order.paidPaise < (order.verifiedTotalPaise ?? 0),
    updatedAt: serverTimestamp(),
  });
  addHistory(batch, order.id, order.status, 'SERVED', staffUid);
  await batch.commit();
}

// ---------- payments ----------

/**
 * Records money received. Payment doc + order paidPaise move together in one
 * batch; rules verify the pair with getAfter(). Never store card/UPI secrets.
 */
export async function recordPayment(
  order: Order,
  amountPaise: number,
  method: PaymentMethod,
  referenceNote: string,
  staffUid: string,
): Promise<void> {
  if (order.verifiedTotalPaise === null) throw new Error('Accept the order before taking payment');
  const paidPaise = order.paidPaise + amountPaise;
  const paymentStatus = paymentStatusFor(order.verifiedTotalPaise, paidPaise);
  const finished = order.status === 'SERVED' || order.status === 'REJECTED' || order.status === 'CANCELLED';
  const batch = writeBatch(db);
  const paymentRef = doc(collection(db, COLLECTIONS.payments));
  batch.set(paymentRef, {
    orderId: order.id,
    tableId: order.tableId,
    amountPaise,
    method,
    status: 'RECEIVED',
    receivedBy: staffUid,
    referenceNote: referenceNote.trim().slice(0, 100),
    createdAt: serverTimestamp(),
  });
  batch.update(doc(db, COLLECTIONS.orders, order.id), {
    paidPaise: increment(amountPaise),
    paymentStatus,
    lastPaymentId: paymentRef.id,
    open: !(paymentStatus === 'PAID' && finished),
    updatedAt: serverTimestamp(),
  });
  await batch.commit();
}

/** Full refund of what was collected on an order (e.g. after a cancellation). */
export async function refundOrder(order: Order, method: PaymentMethod, note: string, staffUid: string): Promise<void> {
  if (order.paidPaise <= 0) return;
  const finished = order.status === 'SERVED' || order.status === 'REJECTED' || order.status === 'CANCELLED';
  const batch = writeBatch(db);
  const paymentRef = doc(collection(db, COLLECTIONS.payments));
  batch.set(paymentRef, {
    orderId: order.id,
    tableId: order.tableId,
    amountPaise: order.paidPaise,
    method,
    status: 'REFUNDED',
    receivedBy: staffUid,
    referenceNote: note.trim().slice(0, 100),
    createdAt: serverTimestamp(),
  });
  batch.update(doc(db, COLLECTIONS.orders, order.id), {
    paidPaise: 0,
    paymentStatus: 'REFUNDED',
    lastPaymentId: paymentRef.id,
    open: !finished,
    updatedAt: serverTimestamp(),
  });
  await batch.commit();
}

// ---------- requests & sessions ----------

export async function resolveRequest(kind: 'billRequests' | 'assistanceRequests', id: string, staffUid: string) {
  const batch = writeBatch(db);
  batch.update(doc(db, COLLECTIONS[kind], id), {
    status: 'RESOLVED',
    resolvedBy: staffUid,
    resolvedAt: serverTimestamp(),
  });
  await batch.commit();
}

