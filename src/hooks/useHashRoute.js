import { useState, useEffect, useCallback } from 'react';

// Tab id → URL hash. "pos" (Prodej) is the default and has no route: bare URL.
const SLUGS = {
  orders: 'objednavky',
  stats: 'statistika',
  settings: 'nastaveni'
};
const TABS = Object.fromEntries(Object.entries(SLUGS).map(([tab, slug]) => [slug, tab]));

const parse = () => TABS[window.location.hash.replace(/^#\/?/, '')] || 'pos';

const bareUrl = () => window.location.pathname + window.location.search;

// The active tab, kept in the URL hash so Back/Forward, reload and bookmarks work
export const useHashRoute = () => {
  const [activeTab, setActiveTab] = useState(parse);

  useEffect(() => {
    // Unknown hash (e.g. #/nonsense) → clean bare URL, without a history entry
    if (window.location.hash && parse() === 'pos') {
      window.history.replaceState(null, '', bareUrl());
    }

    const sync = () => setActiveTab(parse());
    window.addEventListener('hashchange', sync);
    window.addEventListener('popstate', sync);
    return () => {
      window.removeEventListener('hashchange', sync);
      window.removeEventListener('popstate', sync);
    };
  }, []);

  const navigate = useCallback((tab) => {
    if (tab === parse()) return;
    if (SLUGS[tab]) {
      window.location.hash = '/' + SLUGS[tab]; // fires hashchange → sync
    } else {
      window.history.pushState(null, '', bareUrl()); // fires no event
      setActiveTab('pos');
    }
  }, []);

  return [activeTab, navigate];
};
