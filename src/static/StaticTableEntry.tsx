import { useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useCartStore } from '@/store/cartStore';
import { EmptyState } from '@/components/EmptyState';

export const MAX_TABLES = 50;

/** `/t/:tableNumber` — static QR landing. The table only labels the WhatsApp order. */
export function StaticTableEntry() {
  const { tableNumber = '' } = useParams();
  const navigate = useNavigate();
  const setTable = useCartStore((state) => state.setTable);
  const clearTable = useCartStore((state) => state.clearTable);
  const number = /^\d{1,2}$/.test(tableNumber) ? Number(tableNumber) : 0;
  const valid = number >= 1 && number <= MAX_TABLES;

  useEffect(() => {
    if (!valid) {
      clearTable();
      return;
    }
    setTable({ token: '', tableId: `table-${number}`, tableNumber: number, label: `Table ${number}`, active: true });
    navigate('/menu', { replace: true });
  }, [valid, number, setTable, clearTable, navigate]);

  if (valid) return null;
  return (
    <EmptyState
      illustration="/images/illustrations/beans.webp"
      title="We couldn’t read that table"
      body="Please scan the QR code on your table again."
      action={<Link to="/menu" className="btn-secondary">Browse the menu</Link>}
    />
  );
}
