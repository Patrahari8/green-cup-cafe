import type { ReactNode } from 'react';
import { NavLink } from 'react-router';
import { LogOut } from 'lucide-react';
import { Logo } from '@/components/Logo';
import { OfflineBanner } from '@/components/OfflineBanner';
import { useSession } from '@/app/contexts';
import { staffSignOut } from '@/services/authService';
import type { StaffRole } from '@/types/models';

const LINKS: { to: string; label: string; roles: StaffRole[] }[] = [
  { to: '/reception', label: 'Reception', roles: ['ADMIN', 'RECEPTION'] },
  { to: '/kitchen', label: 'Kitchen', roles: ['ADMIN', 'RECEPTION', 'KITCHEN'] },
  { to: '/admin', label: 'Admin', roles: ['ADMIN'] },
];

export function StaffLayout({ children, dark = false, actions }: { children: ReactNode; dark?: boolean; actions?: ReactNode }) {
  const { staff } = useSession();
  return (
    <div className={`min-h-dvh ${dark ? 'bg-[#17140f] text-[#f3ece2]' : 'bg-paper-soft'}`}>
      <OfflineBanner />
      <header className={`no-print sticky top-0 z-30 flex flex-wrap items-center gap-x-5 gap-y-2 border-b px-4 py-2.5 backdrop-blur-md lg:px-6 ${dark ? 'border-white/10 bg-[#17140f]/90' : 'border-line/70 bg-card/90'}`}>
        <div className="flex items-center gap-2.5">
          <Logo size={34} tone={dark ? 'cream' : 'forest'} />
          <span className="font-display text-[17px] font-semibold">Green Cup <span className="font-normal italic opacity-70">staff</span></span>
        </div>
        <nav className="flex gap-1">
          {LINKS.filter((link) => staff && link.roles.includes(staff.role)).map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) =>
                `rounded-full px-3.5 py-1.5 text-sm font-semibold transition ${
                  isActive ? (dark ? 'bg-white text-[#17140f]' : 'bg-green text-white') : dark ? 'text-white/70 hover:bg-white/10' : 'text-ink-soft hover:bg-ink/5'
                }`
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-3">
          {actions}
          <span className={`hidden text-sm sm:inline ${dark ? 'text-white/60' : 'text-ink-faint'}`}>
            {staff?.displayName} · {staff?.role.toLowerCase()}
          </span>
          <button type="button" onClick={() => staffSignOut()} className={`grid size-9 place-items-center rounded-full ${dark ? 'hover:bg-white/10' : 'hover:bg-ink/5'}`} aria-label="Sign out">
            <LogOut className="size-4" />
          </button>
        </div>
      </header>
      {children}
    </div>
  );
}
