// Unambiguous alphabet (no 0/O, 1/I/L) for codes people read aloud.
const REF_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const TOKEN_ALPHABET = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

function randomString(length: number, alphabet: string): string {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  // 256 % 62 bias is negligible for an opaque token; refs are not secrets.
  return Array.from(bytes, (byte) => alphabet[byte % alphabet.length]).join('');
}

/** Opaque table token for QR codes (~143 bits). Not derived from the table number. */
export function newTableToken(): string {
  return randomString(24, TOKEN_ALPHABET);
}

/** Firestore-style document id generated on the client (used for idempotent order creation). */
export function newDocumentId(): string {
  return randomString(20, TOKEN_ALPHABET);
}

/**
 * Human order reference — "T4-K7Q2" with a table, "GC-K7Q2" without (single-QR cafe).
 * Display only, never used as an access secret.
 */
export function newOrderRef(tableNumber: number): string {
  const prefix = tableNumber > 0 ? `T${tableNumber}` : 'GC';
  return `${prefix}-${randomString(4, REF_ALPHABET)}`;
}
