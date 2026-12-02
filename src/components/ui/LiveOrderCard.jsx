import React from 'react';

/**
 * Order being built on the selling phone (not finished or paid yet).
 * Shows "Zrušeno" for a few seconds when the seller cancels it.
 */
const LiveOrderCard = ({ order }) => {
  const isCancelled = order.status === 'cancelled';

  return (
    <article className={`box live-order-card ${isCancelled ? 'live-order-card--cancelled' : ''}`}>
      <h3 className="title is-5 mb-3 live-order-card__title">
        Aktuální objednávka
        {isCancelled && <span className="tag is-danger is-medium">Zrušeno</span>}
      </h3>

      <ul className="live-order-card__items">
        {order.items.map(item => (
          <li key={item.name}>
            <strong>{item.quantity}×</strong> {item.name}
          </li>
        ))}
      </ul>

      {!isCancelled && (
        <p className="help has-text-grey mt-3">Zatím nezaplaceno</p>
      )}
    </article>
  );
};

export default LiveOrderCard;
