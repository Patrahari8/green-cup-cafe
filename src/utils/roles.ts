import type { StaffRole } from '@/types/models';

/** Landing screen for each staff role after sign-in (KITCHEN is legacy: no screen of its own). */
export function homeFor(role: StaffRole): string {
  return role === 'ADMIN' ? '/admin' : '/reception';
}
