import { useState } from 'react';
import { Link } from 'react-router';
import { Printer } from 'lucide-react';
import { QrCard } from '@/features/admin/QrCard';
import { STATIC_SETTINGS } from '@/data/staticMenu';
import { MAX_TABLES } from './StaticTableEntry';

/** Printable table cards for the static site. Each QR opens the menu for that table. */
export function QrCardsPage() {
  const [count, setCount] = useState(8);
  const base = `${window.location.origin}${window.location.pathname}`;
  return (
    <div className="min-h-dvh bg-white p-6">
      <div className="no-print mb-6 flex flex-wrap items-end gap-3">
        <Link to="/" className="btn-secondary">Back</Link>
        <div>
          <label className="label" htmlFor="tables">Number of tables</label>
          <input id="tables" type="number" min={1} max={MAX_TABLES} className="field w-28" value={count} onChange={(e) => setCount(Math.max(1, Math.min(MAX_TABLES, Number(e.target.value) || 1)))} />
        </div>
        <button className="btn-primary" onClick={() => window.print()}><Printer className="size-4" /> Print</button>
      </div>
      <div className="flex flex-wrap gap-6">
        {Array.from({ length: count }, (_, i) => i + 1).map((n) => (
          <QrCard key={n} url={`${base}#/t/${n}`} label={`Table ${n}`} cafeName={STATIC_SETTINGS.cafeName} />
        ))}
      </div>
    </div>
  );
}
