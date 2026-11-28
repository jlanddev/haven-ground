'use client';

import { useEffect } from 'react';

// Route-level error boundary for a property page. Without this file, ANY thrown
// exception in the property page (e.g. a CMS listing with an unexpected shape)
// bubbles to the root and Next.js white-screens the whole site with
// "Application error: a client-side exception has occurred." This boundary
// contains the failure to this page and recovers it automatically.
const RELOAD_KEY = 'hg_prop_reloaded';

export default function PropertyError({ error, reset }) {
  useEffect(() => {
    try { console.error('[property page crashed]', error); } catch (_) {}
    // The page paints static/placeholder data, then refreshes the listing from
    // the CMS; an occasional partial shape can throw during that re-render. One
    // reload reliably recovers it, so auto-reload ONCE per browser session. A
    // listing that is genuinely broken (throws again after the reload) falls
    // through to the friendly message below instead of looping. The budget is
    // renewed on every successful page mount (see page.js), so each future
    // intermittent hiccup gets its own one-shot recovery.
    try {
      if (!sessionStorage.getItem(RELOAD_KEY)) {
        sessionStorage.setItem(RELOAD_KEY, '1');
        window.location.reload();
        return;
      }
    } catch (_) {
      // Storage blocked (private mode): try an in-place re-render instead.
      try { reset(); } catch (__) {}
    }
  }, [error, reset]);

  return (
    <div style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px', textAlign: 'center', fontFamily: 'Georgia, "Times New Roman", serif', color: '#2F4F33', background: '#F5EFE0' }}>
      <div style={{ maxWidth: 440 }}>
        <div style={{ fontSize: 22, marginBottom: 12 }}>Just a moment&hellip;</div>
        <p style={{ color: '#7D6B58', lineHeight: 1.6, marginBottom: 24 }}>
          We&rsquo;re loading this property. If it doesn&rsquo;t appear, tap below to reload.
        </p>
        <button
          onClick={() => { try { sessionStorage.removeItem(RELOAD_KEY); } catch (_) {} window.location.reload(); }}
          style={{ background: '#2F4F33', color: '#fff', border: 'none', borderRadius: 8, padding: '12px 26px', fontSize: 16, cursor: 'pointer', marginRight: 12 }}
        >
          Reload
        </button>
        <a href="/properties" style={{ color: '#2F4F33', textDecoration: 'underline', fontSize: 16 }}>View all properties</a>
      </div>
    </div>
  );
}
