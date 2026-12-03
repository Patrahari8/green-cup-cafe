import {
  collection,
  doc,
  increment,
  runTransaction,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  where,
  writeBatch,
  type Transaction,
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
  TableSession,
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

/** Kitchen: accepted and in-progress orders only. */
export function watchKitchenQueue(onOrders: (orders: Order[]) => void, onError: OnError): Unsubscribe {
  const kitchenOrders = query(
    refs.orders(),
    where('status', 'in', ['ACCEPTED', 'PREPARING']),
    orderBy('createdAt'),
    limit(100),
  );
  return onSnapshot(kitchenOrders, (snapshot) => onOrders(snapshot.docs.map((d) => d.data())), onError);
}

export function watchOpenBillRequests(onRequests: (requests: BillRequest[]) => void, onError: OnError): Unsubscribe {
  const openRequests = query(refs.billRequests(), where('status', '==', 'OPEN'), orderBy('createdAt', 'desc'), limit(50));
  return onSnapshot(openRequests, (snapshot) => onRequests(snapshot.docs.map((d) => d.data())), onError);
}

export function watchOpenAssistance(onRequests: (requests: AssistanceRequest[]) => void, onError: OnError): Unsubscribe {
  const openRequests = query(refs.assistanceRequests(), where('status', '==', 'OPEN'), orderBy('createdAt', 'desc'), limit(50));
  return onSnapshot(openRequests, (snapshot) => onRequests(snapshot.docs.map((d) => d.data())), onError);
}

export function watchOpenSessions(onSessions: (sessions: TableSession[]) => void, onError: OnError): Unsubscribe {
  const openSessions = query(refs.sessions(), where('status', 'in', ['OPEN', 'BILL_REQUESTED']), limit(100));
  return onSnapshot(openSessions, (snapshot) => onSessions(snapshot.docs.map((d) => d.data())), onError);
}

// ---------- order transitions ----------

function historyEntry(orderId: string, from: OrderStatus, to: OrderStatus, staffUid: string, note: string) {
  return { orderId, fromStatus: from, toStatus: to, changedBy: staffUid, changedAt: serverTimestamp(), note: note.slice(0, 200) };
}

/** Audit row written in the same batch/transaction as the status change (rules check the pair). */
function addHistory(writer: WriteBatch | Transaction, orderId: string, from: OrderStatus, to: OrderStatus, staffUid: string, note = '') {
  const ref = doc(collection(db, COLLECTIONS.orderStatusHistory));
  const entry = historyEntry(orderId, from, to, staffUid, note);
  if ('commit' in writer) writer.set(ref, entry);
  else writer.set(ref, entry);
}

/**
 * Accept: store the verified snapshot + totals and link the table's live
 * session, opening one if the table has none. A transaction on the table doc's
 * `currentSessionId` stops two receptionists opening two sessions at once.
 */
export async function acceptOrder(order: Order, verification: VerificationResult, staffUid: string): Promise<void> {
  const tableRef = doc(db, COLLECTIONS.tables, order.tableId);
  await runTransaction(db, async (transaction) => {
    const table = await transaction.get(tableRef);
    let sessionId = (table.get('currentSessionId') as string | null | undefined) ?? null;
    if (!sessionId) {
      const sessionRef = doc(collection(db, COLLECTIONS.tableSessions));
      sessionId = sessionRef.id;
      transaction.set(sessionRef, {
        tableId: order.tableId,
        tableNumber: order.tableNumber,
        status: 'OPEN',
        openedAt: serverTimestamp(),
        openedBy: staffUid,
        closedAt: null,
        closedBy: null,
      });
      transaction.update(tableRef, { currentSessionId: sessionId });
    }
    transaction.update(doc(db, COLLECTIONS.orders, order.id), {
      status: 'ACCEPTED',
      verifiedItems: verification.lines,
      verifiedSubtotalPaise: verification.subtotalPaise,
      verifiedTaxPaise: verification.taxPaise,
      verifiedTotalPaise: verification.totalPaise,
      acceptedAt: serverTimestamp(),
      acceptedBy: staffUid,
      tableSessionId: sessionId,
      updatedAt: serverTimestamp(),
    });
    addHistory(transaction, order.id, order.status, 'ACCEPTED', staffUid);
  });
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

export async function markPreparing(order: Order, staffUid: string): Promise<void> {
  const batch = writeBatch(db);
  batch.update(doc(db, COLLECTIONS.orders, order.id), {
    status: 'PREPARING',
    preparingAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  addHistory(batch, order.id, order.status, 'PREPARING', staffUid);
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

export async function markSessionBillRequested(sessionId: string): Promise<void> {
  const batch = writeBatch(db);
  batch.update(doc(db, COLLECTIONS.tableSessions, sessionId), { status: 'BILL_REQUESTED' });
  await batch.commit();
}

/**
 * Closing is only offered by the UI once every order in the session is settled
 * (rules can't query, so this check lives in the reception screen).
 */
export async function closeSession(session: TableSession, staffUid: string): Promise<void> {
  const batch = writeBatch(db);
  batch.update(doc(db, COLLECTIONS.tables, session.tableId), { currentSessionId: null });
  batch.update(doc(db, COLLECTIONS.tableSessions, session.id), {
    status: 'CLOSED',
    closedAt: serverTimestamp(),
    closedBy: staffUid,
  });
  await batch.commit();
}
