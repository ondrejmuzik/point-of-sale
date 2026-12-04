import React from 'react';

const TabNavigation = ({ activeTab, onTabChange, pendingCount }) => {
  // Real links (href) for semantics; the click itself is handled by the router
  const link = (tab, href) => ({
    href,
    onClick: (e) => {
      e.preventDefault();
      onTabChange(tab);
    }
  });

  return (
    <nav className="tabs is-boxed is-large is-fullwidth tab-navigation">
      <ul>
        <li className={activeTab === 'pos' ? 'is-active' : ''}>
          <a {...link('pos', '/')}>
            <strong>Prodej</strong>
          </a>
        </li>
        <li className={activeTab === 'orders' ? 'is-active' : ''}>
          <a {...link('orders', '#/objednavky')}>
            <strong>Objednávky</strong>
            {pendingCount > 0 && (
              <span className="tag is-warning is-rounded ml-2">
                {pendingCount}
              </span>
            )}
          </a>
        </li>
        <li className={activeTab === 'stats' ? 'is-active' : ''}>
          <a {...link('stats', '#/statistika')}>
            <strong>Statistika</strong>
          </a>
        </li>
      </ul>
    </nav>
  );
};

export default TabNavigation;
