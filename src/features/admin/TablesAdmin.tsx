import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router';
import { Download, Plus, Printer, RefreshCw } from 'lucide-react';
import { createTable, listTables, rotateTableToken, setTableActive, tableUrl } from '@/services/adminService';
import { Spinner } from '@/components/Spinner';
import { ConfirmButton } from '@/components/ConfirmButton';
import { useToast } from '@/store/toastStore';
import { QrPoster } from '@/static/QrPoster';
import { qrPngDataUrl } from './qr';
import type { Table } from '@/types/models';

/**
 * The cafe has ONE QR (no numbered tables). Its link carries a secret token, so
 * only people who scanned it in the cafe can order. "New QR" retires a leaked code.
 */
export function TablesAdmin() {
  const showToast = useToast((s) => s.show);
  const [entries, setEntries] = useState<Table[] | null>(null);

  const reload = useCallback(() => listTables().then(setEntries), []);
  useEffect(() => {
    void reload();
  }, [reload]);

  const act = async (action: () => Promise<void>, message: string) => {
    try {
      await action();
      await reload();
      showToast(message);
    } catch {
      showToast('Action failed', 'error');
    }
  };

  if (!entries) return <Spinner label="Loading QR codes" />;

  if (entries.length === 0)
    return (
      <div className="card mx-auto max-w-md p-6 text-center">
        <h2 className="font-display text-xl font-semibold">Create the cafe QR</h2>
        <p className="mt-2 text-sm text-ink-soft">One code for the whole cafe — put copies at the counter and on the wall. Customers scan it, order with their name, and the order appears on the reception screen.</p>
        <button className="btn-primary mt-5" onClick={() => act(() => createTable(1, 'Green Cup Cafe'), 'Cafe QR created')}>
          <Plus className="size-4" /> Create QR
        </button>
      </div>
    );

  return (
    <div className="grid gap-8">
      {entries.map((entry) => (
        <div key={entry.id} className="grid items-start gap-6 md:grid-cols-[minmax(0,360px)_1fr]">
          <div className={entry.active ? '' : 'opacity-50 grayscale'}>
            <QrPoster url={tableUrl(entry.token)} />
          </div>
          <div className="card p-5">
            <h2 className="font-display text-xl font-semibold">{entry.label}</h2>
            <p className={`mt-1 text-sm font-semibold ${entry.active ? 'text-green-deep' : 'text-danger'}`}>
              {entry.active ? 'Active — customers can order' : 'Paused — this QR can’t place orders'}
            </p>
            <p className="mt-3 break-all font-mono text-xs text-ink-faint">{tableUrl(entry.token)}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link to="/admin/print-qr" className="btn-primary"><Printer className="size-4" /> Print poster</Link>
              <button
                className="btn-secondary"
                onClick={async () => {
                  const anchor = document.createElement('a');
                  anchor.href = await qrPngDataUrl(tableUrl(entry.token));
                  anchor.download = 'green-cup-cafe-qr.png';
                  anchor.click();
                }}
              >
                <Download className="size-4" /> QR image
              </button>
              <ConfirmButton className="btn-secondary" confirmLabel="Old posters stop working" onConfirm={() => act(() => rotateTableToken(entry), 'New QR issued — reprint the posters')}>
                <RefreshCw className="size-4" /> New QR
              </ConfirmButton>
              <ConfirmButton
                className={entry.active ? 'btn-ghost text-danger' : 'btn-primary'}
                confirmLabel="Confirm"
                onConfirm={() => act(() => setTableActive(entry, !entry.active), entry.active ? 'QR paused' : 'QR active again')}
              >
                {entry.active ? 'Pause ordering' : 'Resume ordering'}
              </ConfirmButton>
            </div>
            <p className="mt-4 text-xs leading-relaxed text-ink-faint">
              Print from the live site (not a laptop preview), so the code points to the real address. “New QR” is for when a photo of the code is being misused — every printed poster must then be replaced.
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}

export function PrintQrPage() {
  const [entries, setEntries] = useState<Table[] | null>(null);
  useEffect(() => {
    void listTables().then((all) => setEntries(all.filter((t) => t.active)));
  }, []);
  if (!entries) return <Spinner label="Preparing poster" />;
  return (
    <div className="qr-print-page min-h-dvh bg-white p-6">
      <div className="no-print mb-6 flex items-center gap-3">
        <Link to="/admin/tables" className="btn-secondary">Back</Link>
        <button className="btn-primary" onClick={() => window.print()}><Printer className="size-4" /> Print</button>
        <span className="text-sm text-ink-soft">A5, one poster per page — keep “Background graphics” on.</span>
      </div>
      <div className="flex flex-wrap gap-6">
        {entries.map((entry) => <QrPoster key={entry.id} url={tableUrl(entry.token)} />)}
      </div>
    </div>
  );
}
