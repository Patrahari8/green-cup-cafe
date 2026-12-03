import { NavLink, Navigate, Route, Routes } from 'react-router';
import { BarChart3, Coffee, QrCode, Settings, SlidersHorizontal, Users } from 'lucide-react';
import { StaffLayout } from '@/layouts/StaffLayout';
import { MenuAdmin } from './MenuAdmin';
import { CustomisationAdmin } from './CustomisationAdmin';
import { TablesAdmin } from './TablesAdmin';
import { StaffAdmin } from './StaffAdmin';
import { SettingsAdmin } from './SettingsAdmin';
import { ReportsAdmin } from '@/features/reports/ReportsAdmin';

const TABS = [
  { to: 'reports', label: 'Reports', icon: BarChart3 },
  { to: 'menu', label: 'Menu', icon: Coffee },
  { to: 'customisations', label: 'Customisations', icon: SlidersHorizontal },
  { to: 'tables', label: 'Tables & QR', icon: QrCode },
  { to: 'staff', label: 'Staff', icon: Users },
  { to: 'settings', label: 'Settings', icon: Settings },
];

export function AdminPage() {
  return (
    <StaffLayout>
      <div className="mx-auto max-w-7xl p-4 lg:p-6">
        <nav className="no-scrollbar -mx-4 flex gap-1 overflow-x-auto px-4 pb-4">
          {TABS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={`/admin/${to}`}
              className={({ isActive }) => `flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold ${isActive ? 'bg-card text-green-deep shadow-sm ring-1 ring-line' : 'text-ink-soft hover:bg-ink/5'}`}
            >
              <Icon className="size-4" /> {label}
            </NavLink>
          ))}
        </nav>
        <Routes>
          <Route index element={<Navigate to="reports" replace />} />
          <Route path="reports" element={<ReportsAdmin />} />
          <Route path="menu" element={<MenuAdmin />} />
          <Route path="customisations" element={<CustomisationAdmin />} />
          <Route path="tables" element={<TablesAdmin />} />
          <Route path="staff" element={<StaffAdmin />} />
          <Route path="settings" element={<SettingsAdmin />} />
        </Routes>
      </div>
    </StaffLayout>
  );
}
