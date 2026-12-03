import {
  addDoc,
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  FirestoreError,
} from 'firebase/firestore';
import { db } from '@/firebase/config';
import { COLLECTIONS, refs } from '@/firebase/collections';
import { ensureGuestSession } from './authService';
import type { Order, OrderLineRequest, TableToken } from '@/types/models';
import { serializeLines } from '@/utils/orderLines';

export interface TableContext extends TableToken {
  token: string;
}

/** Validates a QR token. Returns null for unknown or deactivated tables. */
export async function lookupTable(token: string): Promise<TableContext | null> {
  if (!/^[A-Za-z0-9]{16,64}$/.test(token)) return null;
  const snapshot = await getDoc(refs.tableToken(token));
  if (!snapshot.exists()) return null;
  const data = snapshot.data();
  return data.active ? { ...data, token } : null;
}

export interface PlaceOrderInput {
  /** Generated once per checkout attempt; retries reuse it so a double tap can't create two orders. */
  orderId: string;
  orderRef: string;
  table: TableContext;
  customerName: string;
  customerNote: string;
  items: OrderLineRequest[];
}

/**
 * Creates the order with a client-chosen id. If the first write reached the
 * server but the response was lost, the retry is an *update* (denied by rules);
 * we then read the doc back and treat "exists and is mine" as success.
 */
export async function placeOrder(input: PlaceOrderInput): Promise<string> {
  const user = await ensureGuestSession();
  const orderRef = doc(db, COLLECTIONS.orders, input.orderId);
  try {
    await setDoc(orderRef, {
      orderRef: input.orderRef,
      tableId: input.table.tableId,
      tableToken: input.table.token,
      tableNumber: input.table.tableNumber,
      tableSessionId: null,
      customerUid: user.uid,
      customerName: input.customerName.trim().slice(0, 40),
      customerNote: input.customerNote.trim().slice(0, 300),
      items: serializeLines(input.items),
      status: 'PLACED',
      paymentStatus: 'UNPAID',
      open: true,
      verifiedItems: null,
      verifiedSubtotalPaise: null,
      verifiedTaxPaise: null,
      verifiedTotalPaise: null,
      paidPaise: 0,
      currency: 'INR',
      rejectReason: null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    if (error instanceof FirestoreError && error.code === 'permission-denied') {
      const existing = await getDoc(orderRef).catch(() => null);
      if (existing?.exists() && existing.data().customerUid === user.uid) return input.orderId;
    }
    throw error;
  }
  return input.orderId;
}

export function watchOrder(
  orderId: string,
  onOrder: (order: Order | null) => void,
  onError: (error: Error) => void,
): () => void {
  return onSnapshot(
    doc(refs.orders(), orderId),
    (snapshot) => onOrder(snapshot.exists() ? snapshot.data() : null),
    onError,
  );
}

export function watchMyOrders(
  customerUid: string,
  onOrders: (orders: Order[]) => void,
  onError: (error: Error) => void,
): () => void {
  const myOrders = query(
    refs.orders(),
    where('customerUid', '==', customerUid),
    orderBy('createdAt', 'desc'),
    limit(10),
  );
  return onSnapshot(myOrders, (snapshot) => onOrders(snapshot.docs.map((d) => d.data())), onError);
}

export async function cancelMyOrder(orderId: string): Promise<void> {
  await updateDoc(doc(db, COLLECTIONS.orders, orderId), {
    status: 'CANCELLED',
    open: false,
    updatedAt: serverTimestamp(),
  });
}

export async function requestBill(table: TableContext, customerName: string): Promise<void> {
  const user = await ensureGuestSession();
  await addDoc(collection(db, COLLECTIONS.billRequests), {
    tableId: table.tableId,
    tableToken: table.token,
    tableNumber: table.tableNumber,
    customerUid: user.uid,
    customerName: customerName.trim().slice(0, 40),
    status: 'OPEN',
    createdAt: serverTimestamp(),
  });
}

export async function requestAssistance(table: TableContext, customerName: string, message: string): Promise<void> {
  const user = await ensureGuestSession();
  await addDoc(collection(db, COLLECTIONS.assistanceRequests), {
    tableId: table.tableId,
    tableToken: table.token,
    tableNumber: table.tableNumber,
    customerUid: user.uid,
    customerName: customerName.trim().slice(0, 40),
    message: message.trim().slice(0, 200),
    status: 'OPEN',
    createdAt: serverTimestamp(),
  });
}
