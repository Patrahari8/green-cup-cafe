import {
  collection,
  doc,
  type CollectionReference,
  type DocumentReference,
  type DocumentData,
  type FirestoreDataConverter,
  type QueryDocumentSnapshot,
} from 'firebase/firestore';
import { db } from './config';
import type {
  AssistanceRequest,
  BillRequest,
  CafeSettings,
  Category,
  CustomisationGroup,
  CustomisationOption,
  MenuItem,
  Order,
  OrderStatusHistory,
  Payment,
  PublicMenu,
  StaffUser,
  Table,
  TableSession,
  TableToken,
} from '@/types/models';
import { sanitizeLines } from '@/utils/pricing';

/**
 * Minimal converter: puts the document id on the object and trusts the shape
 * (writes are validated by firestore.rules; reads come from our own writers).
 */
function converter<T extends { id: string }>(
  normalize: (value: T) => T = (value) => value,
): FirestoreDataConverter<T, DocumentData> {
  return {
    toFirestore: (value) => {
      const { id: _id, ...rest } = value as T;
      void _id;
      return rest;
    },
    fromFirestore: (snapshot: QueryDocumentSnapshot) => normalize({ ...snapshot.data(), id: snapshot.id } as T),
  };
}

function typed<T extends { id: string }>(path: string, normalize?: (value: T) => T): CollectionReference<T, DocumentData> {
  return collection(db, path).withConverter(converter<T>(normalize));
}

/** Guest-written lines are untrusted: every screen gets sanitised lines, never raw data. */
const normalizeOrder = (order: Order): Order => ({ ...order, items: sanitizeLines(order.items) });

export const COLLECTIONS = {
  users: 'users',
  tables: 'tables',
  tableTokens: 'tableTokens',
  categories: 'categories',
  menuItems: 'menuItems',
  customisationGroups: 'customisationGroups',
  customisationOptions: 'customisationOptions',
  publicMenu: 'publicMenu',
  tableSessions: 'tableSessions',
  orders: 'orders',
  orderStatusHistory: 'orderStatusHistory',
  payments: 'payments',
  billRequests: 'billRequests',
  assistanceRequests: 'assistanceRequests',
  cafeSettings: 'cafeSettings',
} as const;

export const SETTINGS_DOC_ID = 'main';
export const PUBLIC_MENU_DOC_ID = 'current';

export const refs = {
  users: () => typed<StaffUser & { id: string }>(COLLECTIONS.users),
  tables: () => typed<Table>(COLLECTIONS.tables),
  categories: () => typed<Category>(COLLECTIONS.categories),
  menuItems: () => typed<MenuItem>(COLLECTIONS.menuItems),
  groups: () => typed<CustomisationGroup>(COLLECTIONS.customisationGroups),
  options: () => typed<CustomisationOption>(COLLECTIONS.customisationOptions),
  sessions: () => typed<TableSession>(COLLECTIONS.tableSessions),
  orders: () => typed<Order>(COLLECTIONS.orders, normalizeOrder),
  history: () => typed<OrderStatusHistory>(COLLECTIONS.orderStatusHistory),
  payments: () => typed<Payment>(COLLECTIONS.payments),
  billRequests: () => typed<BillRequest>(COLLECTIONS.billRequests),
  assistanceRequests: () => typed<AssistanceRequest>(COLLECTIONS.assistanceRequests),
  tableToken: (token: string) => doc(db, COLLECTIONS.tableTokens, token) as DocumentReference<TableToken>,
  publicMenu: () => doc(db, COLLECTIONS.publicMenu, PUBLIC_MENU_DOC_ID) as DocumentReference<PublicMenu>,
  settings: () => doc(db, COLLECTIONS.cafeSettings, SETTINGS_DOC_ID) as DocumentReference<CafeSettings>,
};
