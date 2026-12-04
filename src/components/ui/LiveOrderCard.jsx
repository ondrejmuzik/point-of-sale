import React from 'react';
import { FREE_TYPES } from '../../utils/freeType';

/**
 * Order being built on the selling phone (not finished or paid yet).
 */
const LiveOrderCard = ({ order }) => {
  const free = FREE_TYPES[order.freeType]; // undefined for a paid order

  return (
    <article className="box live-order-card">
      <div className="live-order-card__head mb-3">
        <h3 className="title is-5 live-order-card__title">
          Právě se objednává…
        </h3>
        {free && (
          <span className={`tag ${free.tagClass}`}>{free.tag}</span>
        )}
      </div>

      <ul className="live-order-card__items">
        {order.items.map(item => (
          <li key={item.name}>
            <strong>{item.quantity}×</strong> {item.name}
          </li>
        ))}
      </ul>

      <p className="help has-text-grey mt-3">
        {free ? 'Zdarma, zatím nedokončeno' : 'Zatím nezaplaceno'}
      </p>
    </article>
  );
};

export default LiveOrderCard;
