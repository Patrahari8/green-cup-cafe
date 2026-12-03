import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router';
import { useSession } from '@/app/contexts';
import { FullPageSpinner } from '@/components/Spinner';
import { EmptyState } from '@/components/EmptyState';
import { staffSignOut } from '@/services/authService';
import type { StaffRole } from '@/types/models';
import { homeFor } from '@/utils/roles';

/** UI guard only — firestore.rules enforce the same roles server-side. */
export function RequireRole({ roles, children }: { roles: StaffRole[]; children: ReactNode }) {
  const { user, staff, loading } = useSession();
  const location = useLocation();

  if (loading) return <FullPageSpinner label="Checking your account" />;
  if (!user || user.isAnonymous) return <Navigate to="/staff/login" replace state={{ from: location.pathname }} />;
  if (!staff || !staff.active)
    return (
      <EmptyState
        tone="error"
        title="No staff access"
        body="This account isn’t linked to an active staff role. Ask the admin to add you."
        action={<button className="btn-secondary" onClick={() => staffSignOut()}>Sign out</button>}
      />
    );
  if (!roles.includes(staff.role)) {
    const home = homeFor(staff.role);
    // Only redirect when the role has a screen it IS allowed on; otherwise show a dead end, never a loop.
    if (home !== location.pathname) return <Navigate to={home} replace />;
    return (
      <EmptyState
        title="Not available for your role"
        body={`You are signed in as ${staff.role.toLowerCase()}. Ask the admin to change your role.`}
        action={<button className="btn-secondary" onClick={() => staffSignOut()}>Sign out</button>}
      />
    );
  }
  return <>{children}</>;
}
