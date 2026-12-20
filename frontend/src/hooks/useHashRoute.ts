import { useEffect, useState } from 'react';

export type AppRoute =
  | { name: 'landing' }
  | { name: 'room'; demo: boolean; autostart: boolean };

export function parseRoute(hash: string): AppRoute {
  // Only "#/..." hashes are app routes. Plain "#section" hashes stay on the
  // landing page so in-page anchors do not collide with routing.
  if (!hash.startsWith('#/')) return { name: 'landing' };
  const clean = hash.replace(/^#\/?/, '');
  const [path, query = ''] = clean.split('?');
  if (path === 'council' || path.startsWith('council/')) {
    const params = new URLSearchParams(query);
    return {
      name: 'room',
      demo: params.get('demo') === '1',
      autostart: params.get('autostart') === '1',
    };
  }
  return { name: 'landing' };
}

export function navigate(hash: string): void {
  if (window.location.hash === hash) {
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    return;
  }
  window.location.hash = hash;
}

/** Update the URL without firing hashchange (used after consuming ?autostart). */
export function replaceHash(hash: string): void {
  if (window.location.hash === hash) return;
  window.history.replaceState(null, '', hash);
}

export function useHashRoute(): AppRoute {
  const [route, setRoute] = useState<AppRoute>(() => parseRoute(window.location.hash));

  useEffect(() => {
    const onChange = () => setRoute(parseRoute(window.location.hash));
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);

  return route;
}
