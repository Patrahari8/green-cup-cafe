import { useCallback, useEffect, useState } from 'react';
import { useSession } from '@/app/contexts';
import { listStaff, saveStaff } from '@/services/adminService';
import { Spinner } from '@/components/Spinner';
import { useToast } from '@/store/toastStore';
import type { StaffRole, StaffUser } from '@/types/models';

/** Two screens only — customer and reception — so staff are reception or admin. */
const ROLES: StaffRole[] = ['RECEPTION', 'ADMIN'];

/**
 * Staff provisioning (no public sign-up):
 * 1. Create the login in Firebase Console → Authentication → Add user.
 * 2. Copy its User UID and link it to a role here.
 * Rules stop anyone (even an admin) changing their own role.
 */
export function StaffAdmin() {
  const { staff: me } = useSession();
  const showToast = useToast((s) => s.show);
  const [staff, setStaff] = useState<StaffUser[] | null>(null);
  const [form, setForm] = useState({ uid: '', displayName: '', email: '', role: 'RECEPTION' as StaffRole });

  const reload = useCallback(() => listStaff().then(setStaff), []);
  useEffect(() => {
    void reload();
  }, [reload]);

  const save = async (uid: string, values: Omit<StaffUser, 'uid'>, isNew: boolean) => {
    try {
      await saveStaff(uid, values, isNew);
      await reload();
      showToast('Staff saved');
    } catch {
      showToast('Save failed — you cannot edit your own role', 'error');
    }
  };

  if (!staff) return <Spinner label="Loading staff" />;

  return (
    <div className="max-w-4xl">
      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-paper-soft text-left text-xs uppercase tracking-wide text-ink-faint">
            <tr><th className="px-4 py-2.5">Name</th><th className="px-4 py-2.5">Email</th><th className="px-4 py-2.5">Role</th><th className="px-4 py-2.5">Active</th></tr>
          </thead>
          <tbody className="divide-y divide-line/60">
            {staff.map((member) => {
              const self = member.uid === me?.uid;
              return (
                <tr key={member.uid}>
                  <td className="px-4 py-2.5 font-medium">{member.displayName}{self && <span className="ml-2 text-xs text-ink-faint">(you)</span>}</td>
                  <td className="px-4 py-2.5 text-ink-soft">{member.email}</td>
                  <td className="px-4 py-2.5">
                    <select className="field py-1.5" disabled={self} value={member.role} onChange={(e) => save(member.uid, { ...member, role: e.target.value as StaffRole }, false)}>
                      {ROLES.map((r) => <option key={r} value={r}>{r.toLowerCase()}</option>)}
                      {!ROLES.includes(member.role) && <option value={member.role} disabled>{member.role.toLowerCase()} (no screen)</option>}
                    </select>
                  </td>
                  <td className="px-4 py-2.5">
                    <input type="checkbox" disabled={self} checked={member.active} onChange={() => save(member.uid, { ...member, active: !member.active }, false)} aria-label={`${member.displayName} active`} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <form
        className="card mt-6 grid gap-3 p-5 sm:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (!form.uid.trim() || !form.displayName.trim()) return;
          void save(form.uid.trim(), { displayName: form.displayName.trim(), email: form.email.trim(), role: form.role, active: true }, true);
          setForm({ uid: '', displayName: '', email: '', role: 'RECEPTION' });
        }}
      >
        <h3 className="font-display text-lg font-semibold sm:col-span-2">Link a staff login</h3>
        <p className="text-sm text-ink-soft sm:col-span-2">
          First create the account in <strong>Firebase Console → Authentication → Users → Add user</strong>, then paste its <em>User UID</em> here.
        </p>
        <input className="field sm:col-span-2" placeholder="User UID" value={form.uid} onChange={(e) => setForm({ ...form, uid: e.target.value })} />
        <input className="field" placeholder="Display name" value={form.displayName} onChange={(e) => setForm({ ...form, displayName: e.target.value })} />
        <input className="field" placeholder="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        <select className="field" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as StaffRole })}>
          {ROLES.map((r) => <option key={r} value={r}>{r.toLowerCase()}</option>)}
        </select>
        <button className="btn-primary">Link account</button>
      </form>
    </div>
  );
}
