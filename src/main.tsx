import { StrictMode, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import { IS_STATIC } from './utils/appMode';

const root = createRoot(document.getElementById('root')!);
const render = (node: ReactNode) => root.render(<StrictMode>{node}</StrictMode>);

if (IS_STATIC) {
  // GitHub Pages build: no Firebase code is loaded or bundled.
  void import('./static/StaticApp').then(({ StaticApp }) => render(<StaticApp />));
} else {
  void import('./firebase/config').then(({ missingFirebaseConfig }) => {
    if (missingFirebaseConfig.length > 0) {
      // Fail loudly in setup instead of rendering a broken app.
      render(
        <div style={{ fontFamily: 'system-ui', padding: 24, maxWidth: 560, margin: '0 auto' }}>
          <h1>Firebase is not configured</h1>
          <p>Missing environment variables: {missingFirebaseConfig.join(', ')}.</p>
          <p>Copy <code>.env.example</code> to <code>.env</code> and fill it in (see README).</p>
        </div>,
      );
      return;
    }
    void import('./app/App').then(({ App }) => render(<App />));
  });
}
