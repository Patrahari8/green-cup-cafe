import {
  getDocs,
  limit,
  orderBy,
  query,
  startAfter,
  Timestamp,
  where,
  type CollectionReference,
  type DocumentData,
  type QueryDocumentSnapshot,
} from 'firebase/firestore';
import { refs } from '@/firebase/collections';
import type { Order, Payment } from '@/types/models';

const PAGE_SIZE = 200;
/** Hard ceiling so one report can't burn the daily free read quota. */
const MAX_DOCS = 2000;

async function readRange<T extends { id: string }>(
  base: () => CollectionReference<T, DocumentData>,
  start: Date,
  end: Date,
): Promise<{ rows: T[]; truncated: boolean }> {
  const rows: T[] = [];
  let cursor: QueryDocumentSnapshot<T, DocumentData> | undefined;
  for (;;) {
    const constraints = [
      where('createdAt', '>=', Timestamp.fromDate(start)),
      where('createdAt', '<', Timestamp.fromDate(end)),
      orderBy('createdAt'),
      ...(cursor ? [startAfter(cursor)] : []),
      limit(PAGE_SIZE),
    ];
    const page = await getDocs(query(base(), ...constraints));
    rows.push(...page.docs.map((d) => d.data()));
    if (page.size < PAGE_SIZE) return { rows, truncated: false };
    if (rows.length >= MAX_DOCS) return { rows, truncated: true };
    cursor = page.docs[page.docs.length - 1];
  }
}

export async function loadReportData(start: Date, end: Date) {
  const [orders, payments] = await Promise.all([
    readRange<Order>(refs.orders, start, end),
    readRange<Payment>(refs.payments, start, end),
  ]);
  return { orders: orders.rows, payments: payments.rows, truncated: orders.truncated || payments.truncated };
}
