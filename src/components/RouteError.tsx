import { useRouteError } from 'react-router';
import { Logo } from './Logo';

/** Shown instead of a blank screen if any page throws while rendering. */
export function RouteError() {
  const error = useRouteError();
  console.error(error);
  return (
    <div className="paper-texture grid min-h-dvh place-items-center px-6 text-center">
      <div className="max-w-sm">
        <Logo size={96} className="mx-auto" />
        <h1 className="mt-5 font-display text-2xl font-semibold">Something went wrong</h1>
        <p className="mt-2 text-ink-soft">This screen hit an unexpected problem. Reloading usually fixes it.</p>
        <div className="mt-6 flex justify-center gap-3">
          <button type="button" className="btn-primary" onClick={() => window.location.reload()}>Reload</button>
          <a href="/" className="btn-secondary">Home</a>
        </div>
      </div>
    </div>
  );
}
