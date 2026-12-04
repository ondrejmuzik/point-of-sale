import React from 'react';
import { products } from '../../constants/products';
import { FREE_TYPES, freeTypeOf } from '../../utils/freeType';

const PendingOrderCard = ({
  order,
  onEdit,
  onComplete,
  onDelete,
  isOnline
}) => {
  // Group beverages with cups and sort items
  const getSortedAndGroupedItems = () => {
    const items = [...order.items];
    const productIds = products.map(p => p.id);

    // Separate items by type
    const beverages = items.filter(item => productIds.includes(item.id));
    const cups = items.filter(item => item.id === 'cup');
    const extraCups = items.filter(item => item.id === 'cup-extra');
    const cupReturns = items.filter(item => item.id === 'return');

    const groupedItems = [];
    const usedCupIds = new Set();

    // Group each beverage with a cup
    beverages.forEach(beverage => {
      // Find a matching cup that hasn't been used yet
      const matchingCup = cups.find(cup => !usedCupIds.has(cup.itemId));

      if (matchingCup) {
        usedCupIds.add(matchingCup.itemId);
        // Create a grouped item with both beverage and cup
        groupedItems.push({
          itemId: `${beverage.itemId}-grouped`,
          isGrouped: true,
          beverage: beverage,
          cup: matchingCup
        });
      } else {
        // No cup available, show beverage alone (shouldn't happen in normal use)
        groupedItems.push(beverage);
      }
    });

    // Add extra cups (sold separately)
    groupedItems.push(...extraCups);

    // Add cup returns
    groupedItems.push(...cupReturns);

    // Sort by product order
    const orderMap = {};
    productIds.forEach((id, index) => {
      orderMap[id] = index;
    });
    orderMap['cup'] = productIds.length;
    orderMap['cup-extra'] = productIds.length;
    orderMap['return'] = productIds.length + 1;

    return groupedItems.sort((a, b) => {
      const orderA = orderMap[a.isGrouped ? a.beverage.id : a.id] ?? 999;
      const orderB = orderMap[b.isGrouped ? b.beverage.id : b.id] ?? 999;
      return orderA - orderB;
    });
  };

  const sortedAndGroupedItems = getSortedAndGroupedItems();

  const isOfflineOrder = order.order_number === null;

  // Actions need the database: not for unsynced orders, not without connection
  const actionsDisabled = isOfflineOrder || !isOnline;
  const disabledTitle = isOfflineOrder ? 'Počkejte na synchronizaci' : 'Bez připojení';

  return (
    <article className="box order-card has-background-warning-light">
      <h3 className="title is-4 mb-4" style={{ color: '#b53839', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        Objednávka{order.order_number ? ` #${order.order_number}` : ''}
        {isOfflineOrder && <span className="tag is-info">Offline</span>}
      </h3>
      <header className="level is-mobile mb-4">
        <div className="level-left">
          <div className="level-item">
            <div>
              <p className="subtitle is-5 has-text-grey">{order.timestamp}</p>
            </div>
          </div>
        </div>
        <div className="level-right">
          <div className="level-item">
            {order.is_staff_order ? (
              <span className={`tag ${FREE_TYPES[freeTypeOf(order)].tagClass}`}>
                {FREE_TYPES[freeTypeOf(order)].tag}
              </span>
            ) : (
              <>
                {order.payment_method === 'qr' && (
                  <span className="tag is-success is-light mr-2">QR</span>
                )}
                <p className="title is-5">{order.total},-</p>
              </>
            )}
          </div>
        </div>
      </header>

      <div className="order-items mb-4">
        {sortedAndGroupedItems.map((item) => (
          <div
            key={item.itemId}
            className="order-list-item"
          >
            {item.isGrouped ? (
              // Grouped beverage + cup: show on separate lines
              <>
                <div className="level is-mobile" style={{ marginBottom: '0.25rem' }}>
                  <div className="level-left">
                    <div className="level-item">
                      <span style={{ fontSize: '1.1rem', fontWeight: 'bold' }}>
                        {item.beverage.name}
                      </span>
                    </div>
                  </div>
                  <div className="level-right">
                    <div className="level-item">
                      <span style={{ fontSize: '1.1rem', fontWeight: 'bold' }}>{item.beverage.price.toFixed(0)},-</span>
                    </div>
                  </div>
                </div>
                <div className="level is-mobile">
                  <div className="level-left">
                    <div className="level-item">
                      <span style={{ fontSize: '1.1rem', opacity: 0.6 }}>
                        Kelímek
                      </span>
                    </div>
                  </div>
                  <div className="level-right">
                    <div className="level-item">
                      <span style={{ fontSize: '1.1rem' }}>{item.cup.price.toFixed(0)},-</span>
                    </div>
                  </div>
                </div>
              </>
            ) : (
              // Non-grouped item: show normally
              <div className="level is-mobile">
                <div className="level-left">
                  <div className="level-item">
                    <span style={{ fontSize: '1.1rem' }}>{item.name}</span>
                  </div>
                </div>
                <div className="level-right">
                  <div className="level-item">
                    <span style={{ fontSize: '1.1rem' }}>{item.price.toFixed(0)},-</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      {order.note && (
        <div className="mb-4" style={{ borderTop: '1px solid rgba(0,0,0,0.1)', paddingTop: '1rem' }}>
          <p className="has-text-grey-dark" style={{
            fontSize: '0.9rem',
            fontStyle: 'italic',
            padding: '0.5rem',
            backgroundColor: 'rgba(0,0,0,0.03)',
            borderRadius: '4px'
          }}>
            {order.note}
          </p>
        </div>
      )}

      <div className="buttons mb-4">
        <button
          onClick={() => onComplete(order)}
          className="button is-large is-success"
          style={{ flex: 1 }}
          disabled={actionsDisabled}
          title={actionsDisabled ? disabledTitle : ''}
        >
          <span>Uzavřít<span className="is-hidden-mobile"> objednávku</span></span>
        </button>
      </div>

      <div className="level is-mobile">
        <div className="level-left">
          <div className="level-item">
            <button
              onClick={() => onEdit(order)}
              className="button is-warning"
              disabled={actionsDisabled}
              title={actionsDisabled ? disabledTitle : ''}
            >
              Upravit objednávku
            </button>
          </div>
        </div>
        <div className="level-right">
          <div className="level-item">
            <button
              onClick={() => onDelete(order)}
              className="button is-danger has-text-white"
              disabled={actionsDisabled}
              title={actionsDisabled ? disabledTitle : ''}
            >
              &times;️
            </button>
          </div>
        </div>
      </div>

    </article>
  );
};

export default PendingOrderCard;
