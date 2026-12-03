import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router';
import { Download, Plus, Printer, RefreshCw } from 'lucide-react';
import { createTable, listTables, rotateTableToken, setTableActive, tableUrl } from '@/services/adminService';
import { useSettings } from '@/app/contexts';
import { Spinner } from '@/components/Spinner';
import { ConfirmButton } from '@/components/ConfirmButton';
import { useToast } from '@/store/toastStore';
import { qrPngDataUrl } from './qr';
import { QrCard } from './QrCard';
import type { Table } from '@/types/models';

export function TablesAdmin() {
  const settings = useSettings();
  const showToast = useToast((s) => s.show);
  const [tables, setTables] = useState<Table[] | null>(null);
  const [number, setNumber] = useState('');
  const [label, setLabel] = useState('');

  const reload = useCallback(() => listTables().then(setTables), []);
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

  if (!tables) return <Spinner label="Loading tables" />;
  const nextNumber = Math.max(0, ...tables.map((t) => t.tableNumber)) + 1;

  return (
    <div>
      <form
        className="flex flex-wrap items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const tableNumber = Number(number || nextNumber);
          if (!Number.isInteger(tableNumber) || tableNumber < 1) return;
          if (tables.some((t) => t.tableNumber === tableNumber)) return showToast(`Table ${tableNumber} already exists`, 'error');
          void act(() => createTable(tableNumber, label.trim() || `Table ${tableNumber}`), `Table ${tableNumber} created`);
          setNumber('');
          setLabel('');
        }}
      >
        <div>
          <label className="label" htmlFor="table-number">Table no.</label>
          <input id="table-number" className="field w-28" inputMode="numeric" placeholder={String(nextNumber)} value={number} onChange={(e) => setNumber(e.target.value)} />
        </div>
        <div className="min-w-48 flex-1">
          <label className="label" htmlFor="table-label">Label</label>
          <input id="table-label" className="field" placeholder={`Table ${number || nextNumber}`} value={label} onChange={(e) => setLabel(e.target.value)} />
        </div>
        <button className="btn-primary"><Plus className="size-4" /> Add table</button>
        <Link to="/admin/print-qr" className="btn-secondary"><Printer className="size-4" /> Print all QR cards</Link>
      </form>

      {tables.length === 0 && <p className="mt-8 rounded-2xl border border-dashed border-line p-6 text-center text-sm text-ink-faint">No tables yet — add one to get its QR code.</p>}

      <div className="mt-6 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {tables.map((table) => (
          <div key={table.id} className={`card flex flex-col items-center p-5 ${table.active ? '' : 'opacity-60'}`}>
            <QrCard url={tableUrl(table.token)} label={table.label} cafeName={settings.cafeName} />
            <p className="mt-3 w-full truncate text-center text-xs text-ink-faint" title={tableUrl(table.token)}>{tableUrl(table.token)}</p>
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              <button
                className="btn-secondary min-h-0 py-2 text-sm"
                onClick={async () => {
                  const anchor = document.createElement('a');
                  anchor.href = await qrPngDataUrl(tableUrl(table.token));
                  anchor.download = `green-cup-${table.label.replace(/\s+/g, '-').toLowerCase()}-qr.png`;
                  anchor.click();
                }}
              >
                <Download className="size-4" /> PNG
              </button>
              <ConfirmButton className="btn-secondary min-h-0 py-2 text-sm" confirmLabel="Confirm new QR" onConfirm={() => act(() => rotateTableToken(table), `${table.label}: new QR issued`)}>
                <RefreshCw className="size-4" /> New QR
              </ConfirmButton>
              <ConfirmButton
                className={`min-h-0 py-2 text-sm ${table.active ? 'btn-ghost text-danger' : 'btn-primary'}`}
                confirmLabel="Confirm"
                onConfirm={() => act(() => setTableActive(table, !table.active), `${table.label} ${table.active ? 'deactivated' : 'activated'}`)}
              >
                {table.active ? 'Deactivate' : 'Activate'}
              </ConfirmButton>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function PrintQrPage() {
  const settings = useSettings();
  const [tables, setTables] = useState<Table[] | null>(null);
  useEffect(() => {
    void listTables().then((all) => setTables(all.filter((t) => t.active)));
  }, []);
  if (!tables) return <Spinner label="Preparing cards" />;
  return (
    <div className="bg-white p-6">
      <div className="no-print mb-6 flex items-center gap-3">
        <Link to="/admin/tables" className="btn-secondary">Back</Link>
        <button className="btn-primary" onClick={() => window.print()}><Printer className="size-4" /> Print</button>
        <span className="text-sm text-ink-soft">{tables.length} active tables</span>
      </div>
      <div className="flex flex-wrap gap-6">
        {tables.map((table) => <QrCard key={table.id} url={tableUrl(table.token)} label={table.label} cafeName={settings.cafeName} />)}
      </div>
    </div>
  );
}
