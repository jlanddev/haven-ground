'use client';

import { useEffect } from 'react';

// Last-resort error boundary. Catches an exception thrown in the root layout
// itself (which a route-level error.js cannot catch). Replaces the whole
// document, so it must render <html>/<body>. Keeps the site from ever showing
// the bare "Application error" white screen.
const RELOAD_KEY = 'hg_global_reloaded';

export default function GlobalError({ error, reset }) {
  useEffect(() => {
    try { console.error('[site crashed]', error); } catch (_) {}
    try {
      if (!sessionStorage.getItem(RELOAD_KEY)) {
        sessionStorage.setItem(RELOAD_KEY, '1');
        window.location.reload();
      }
    } catch (_) {
      try { reset(); } catch (__) {}
    }
  }, [error, reset]);

  return (
    <html lang="en">
      <body style={{ margin: 0, minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#F5EFE0', color: '#2F4F33', fontFamily: 'Georgia, "Times New Roman", serif', textAlign: 'center', padding: 24 }}>
        <div style={{ maxWidth: 440 }}>
          <div style={{ fontSize: 22, marginBottom: 12 }}>Just a moment&hellip;</div>
          <p style={{ color: '#7D6B58', lineHeight: 1.6, marginBottom: 24 }}>
            We hit a snag loading the page. It should refresh on its own&mdash;if not, tap below.
          </p>
          <button
            onClick={() => { try { sessionStorage.removeItem(RELOAD_KEY); } catch (_) {} window.location.reload(); }}
            style={{ background: '#2F4F33', color: '#fff', border: 'none', borderRadius: 8, padding: '12px 26px', fontSize: 16, cursor: 'pointer' }}
          >
            Reload
          </button>
        </div>
      </body>
    </html>
  );
}
