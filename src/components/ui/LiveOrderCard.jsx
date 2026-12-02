import React from 'react';

/**
 * Order being built on the selling phone (not finished or paid yet).
 */
const LiveOrderCard = ({ order }) => {
  return (
    <article className="box live-order-card">
      <h3 className="title is-5 mb-3 live-order-card__title">
        Právě se objednává…
      </h3>

      <ul className="live-order-card__items">
        {order.items.map(item => (
          <li key={item.name}>
            <strong>{item.quantity}×</strong> {item.name}
          </li>
        ))}
      </ul>

      <p className="help has-text-grey mt-3">Zatím nezaplaceno</p>
    </article>
  );
};

export default LiveOrderCard;
