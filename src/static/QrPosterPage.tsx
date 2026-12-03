import { useState } from 'react';
import { Link } from 'react-router';
import { Printer } from 'lucide-react';
import { QrCard } from '@/features/admin/QrCard';
import { STATIC_SETTINGS } from '@/data/staticMenu';

/** One QR for the whole cafe (no table numbers). Print as many copies as needed. */
export function QrPosterPage() {
  const [copies, setCopies] = useState(1);
  const menuUrl = `${window.location.origin}${window.location.pathname}#/menu`;
  return (
    <div className="min-h-dvh bg-white p-6">
      <div className="no-print mb-6 flex flex-wrap items-end gap-3">
        <Link to="/" className="btn-secondary">Back</Link>
        <div>
          <label className="label" htmlFor="copies">Copies</label>
          <input id="copies" type="number" min={1} max={12} className="field w-24" value={copies} onChange={(e) => setCopies(Math.max(1, Math.min(12, Number(e.target.value) || 1)))} />
        </div>
        <button className="btn-primary" onClick={() => window.print()}><Printer className="size-4" /> Print</button>
        <p className="w-full text-sm text-ink-soft">Every copy is the same code — put one at the counter and one on the wall. It opens: <span className="font-mono text-xs">{menuUrl}</span></p>
      </div>
      <div className="flex flex-wrap gap-6">
        {Array.from({ length: copies }, (_, i) => (
          <QrCard key={i} url={menuUrl} label="Menu & Order" cafeName={STATIC_SETTINGS.cafeName} />
        ))}
      </div>
    </div>
  );
}
