import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { lookupTable } from '@/services/customerService';
import { useCartStore } from '@/store/cartStore';
import { FullPageSpinner } from '@/components/Spinner';
import { EmptyState } from '@/components/EmptyState';

/** `/t/:tableToken` — the QR landing. Validates the opaque token, then opens the menu. */
export function TableEntryPage() {
  const { tableToken = '' } = useParams();
  const navigate = useNavigate();
  const setTable = useCartStore((state) => state.setTable);
  const clearTable = useCartStore((state) => state.clearTable);
  const [state, setState] = useState<'checking' | 'invalid' | 'error'>('checking');

  useEffect(() => {
    let cancelled = false;
    lookupTable(tableToken)
      .then((table) => {
        if (cancelled) return;
        if (!table) {
          // A dead/unknown QR must not leave an old table able to order.
          clearTable();
          return setState('invalid');
        }
        setTable(table);
        navigate('/menu', { replace: true });
      })
      .catch(() => !cancelled && setState('error'));
    return () => {
      cancelled = true;
    };
  }, [tableToken, navigate, setTable, clearTable]);

  if (state === 'checking') return <FullPageSpinner label="Finding your table" />;
  return (
    <EmptyState
      illustration="/images/illustrations/beans.webp"
      tone={state === 'error' ? 'error' : 'neutral'}
      title={state === 'invalid' ? 'This table code isn’t active' : 'We couldn’t reach the cafe'}
      body={
        state === 'invalid'
          ? 'Please ask the counter for help, or scan the QR code on your table again.'
          : 'Check your internet connection and try scanning again.'
      }
      action={<Link to="/menu" className="btn-secondary">Browse the menu</Link>}
    />
  );
}
