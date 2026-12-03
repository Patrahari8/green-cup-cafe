import type { StaffRole } from '@/types/models';

/** Landing screen for each staff role after sign-in. */
export function homeFor(role: StaffRole): string {
  return role === 'KITCHEN' ? '/kitchen' : role === 'RECEPTION' ? '/reception' : '/admin';
}
