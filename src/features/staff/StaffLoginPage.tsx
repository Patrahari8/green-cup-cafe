import { useState } from 'react';
import { Navigate, useLocation } from 'react-router';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { FirebaseError } from 'firebase/app';
import { Loader2, LockKeyhole } from 'lucide-react';
import { Logo } from '@/components/Logo';
import { useSession } from '@/app/contexts';
import { staffSignIn } from '@/services/authService';
import { homeFor } from '@/utils/roles';

const schema = z.object({
  email: z.string().trim().email('Enter a valid email'),
  password: z.string().min(6, 'At least 6 characters'),
});
type LoginValues = z.infer<typeof schema>;

export function StaffLoginPage() {
  const { staff, loading } = useSession();
  const location = useLocation();
  const [error, setError] = useState<string | null>(null);
  const { register, handleSubmit, formState } = useForm<LoginValues>({ resolver: zodResolver(schema) });

  if (!loading && staff?.active) {
    const from = (location.state as { from?: string } | null)?.from;
    return <Navigate to={from ?? homeFor(staff.role)} replace />;
  }

  const onSubmit = handleSubmit(async ({ email, password }) => {
    setError(null);
    try {
      await staffSignIn(email, password);
    } catch (failure) {
      const code = failure instanceof FirebaseError ? failure.code : '';
      setError(
        code === 'auth/too-many-requests'
          ? 'Too many attempts. Wait a minute and try again.'
          : code === 'auth/network-request-failed'
            ? 'No connection. Check the internet and retry.'
            : 'Email or password is incorrect.',
      );
    }
  });

  return (
    <div className="paper-texture grid min-h-dvh place-items-center px-5">
      <form onSubmit={onSubmit} className="card w-full max-w-sm p-7" noValidate>
        <Logo size={88} className="mx-auto" />
        <h1 className="mt-4 text-center font-display text-2xl font-semibold">Staff sign in</h1>
        <p className="mt-1 text-center text-sm text-ink-soft">Reception, kitchen and admin</p>
        <div className="mt-6 space-y-4">
          <div>
            <label htmlFor="email" className="label">Email</label>
            <input id="email" type="email" autoComplete="username" className="field" {...register('email')} />
            {formState.errors.email && <p className="mt-1 text-xs text-danger">{formState.errors.email.message}</p>}
          </div>
          <div>
            <label htmlFor="password" className="label">Password</label>
            <input id="password" type="password" autoComplete="current-password" className="field" {...register('password')} />
            {formState.errors.password && <p className="mt-1 text-xs text-danger">{formState.errors.password.message}</p>}
          </div>
        </div>
        {error && <p role="alert" className="mt-4 rounded-xl bg-danger-tint px-3 py-2 text-sm text-danger">{error}</p>}
        <button type="submit" className="btn-primary mt-6 w-full" disabled={formState.isSubmitting}>
          {formState.isSubmitting ? <Loader2 className="size-5 animate-spin" /> : <><LockKeyhole className="size-4" /> Sign in</>}
        </button>
        <p className="mt-4 text-center text-xs text-ink-faint">Accounts are created by the cafe admin. There is no public sign-up.</p>
      </form>
    </div>
  );
}
