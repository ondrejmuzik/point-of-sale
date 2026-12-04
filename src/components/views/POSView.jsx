import React, { useState } from 'react';
import { products, cupDeposit } from '../../constants/products';
import ProductButton from '../ui/ProductButton';
import CartItem from '../ui/CartItem';
import PaymentConfirmModal from '../modals/PaymentConfirmModal';
import cupIcon from '../../assets/cup.svg';
import cupReturnIcon from '../../assets/cup-return.svg';
import qrCodeIcon from '../../assets/qr-code.svg';
import { FREE_TYPES } from '../../utils/freeType';

const POSView = ({
  orderNumber,
  editingOrder,
  cart,
  clickedButton,
  orderNote,
  onOrderNoteChange,
  onAddToCart,
  onAddCupReturn,
  onUpdateQuantity,
  onClearCart,
  onCancelEdit,
  onCompleteOrder,
  onShowQRCode,
  getTotal,
  isStaffOrder,
  freeType,
  onSelectFreeType,
  isOnline,
  paymentMethod,
  onPaymentMethodChange
}) => {
  const [showPaymentConfirm, setShowPaymentConfirm] = useState(false);

  // Sort cart items based on product grid order and filter out auto cups
  const getSortedCart = () => {
    const productOrder = products.map(p => p.id);
    // Define order: products first, then extra cups, then cup return
    const orderMap = {};
    productOrder.forEach((id, index) => {
      orderMap[id] = index;
    });
    orderMap['cup-extra'] = productOrder.length;
    orderMap['cup-return'] = productOrder.length + 1;

    // Filter out auto cup items as they'll be shown under beverages
    const filteredCart = cart.filter(item => item.id !== 'cup');

    return filteredCart.sort((a, b) => {
      const orderA = orderMap[a.id] ?? orderMap[a.cartKey] ?? 999;
      const orderB = orderMap[b.id] ?? orderMap[b.cartKey] ?? 999;
      return orderA - orderB;
    });
  };

  const sortedCart = getSortedCart();

  // Saving changes to an existing order needs the database
  const saveDisabled = !!editingOrder && !isOnline;
  const cupItem = cart.find(item => item.id === 'cup');

  // Scroll to cart section
  const scrollToCart = () => {
    const cartElement = document.querySelector('.order-summary');
    if (cartElement) {
      cartElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  // Scroll to top of the view
  const scrollToTop = () => {
    const tabNavigation = document.querySelector('.tab-navigation');
    if (tabNavigation) {
      tabNavigation.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  // Handle order completion with scroll to top
  const handleCompleteOrder = () => {
    // For editing orders or staff orders, complete immediately without confirmation
    if (editingOrder || isStaffOrder) {
      onCompleteOrder();
      scrollToTop();
    } else {
      // For new orders, show payment confirmation modal
      setShowPaymentConfirm(true);
    }
  };

  // Handle payment confirmation
  const handlePaymentConfirmed = () => {
    setShowPaymentConfirm(false);
    onCompleteOrder();
    scrollToTop();
  };

  // Handle payment confirmation cancellation
  const handlePaymentCancelled = () => {
    setShowPaymentConfirm(false);
  };

  return (
    <section className="section pos-view">
      <div className="container">
        <div className="columns">
          {/* Left Side - Product Grid */}
          <div className="column is-6">
            <div className="product-grid">
              {products.map(product => (
                <ProductButton
                  key={product.id}
                  product={product}
                  onClick={onAddToCart}
                  isClicked={clickedButton === product.id}
                />
              ))}

              {/* Buy Cup Button */}
              <button
                onClick={() => onAddToCart({ id: 'cup', name: 'Kelímek', price: cupDeposit, icon: 'cup.svg' })}
                className="product-card product-card--cup"
              >
                <div className="product-card__icon">
                  <img src={cupIcon} alt="Kelímek" />
                </div>
                <div className="product-card__name">Kelímek</div>
                <div className="product-card__price">{cupDeposit.toFixed(0)},-</div>
              </button>

              {/* Cup Return Button */}
              <button
                onClick={onAddCupReturn}
                className="product-card product-card--return"
              >
                <div className="product-card__icon">
                  <img src={cupReturnIcon} alt="Vrácení kelímku" />
                </div>
                <div className="product-card__name">Vrácení kelímku</div>
                <div className="product-card__price">{-cupDeposit.toFixed(0)},-</div>
              </button>
            </div>
          </div>

          {/* Right Side - Order Summary */}
          <div className="column is-6">
            <div className="order-summary">
              <div className="order-summary__inner">
                <h2 className="order-summary__title">
                  {editingOrder
                    ? `Úprava objednávky${editingOrder.order_number ? ` #${editingOrder.order_number}` : ''}`
                    : `Objednávka${cart.length > 0 && isOnline && orderNumber ? ` #${orderNumber}` : ''}`
                  }
                </h2>

                {cart.length > 0 ? (
                  <>
                    <div className="order-summary__items">
                      {sortedCart.map(item => (
                        <CartItem
                          key={item.cartKey}
                          item={item}
                          onUpdateQuantity={onUpdateQuantity}
                          cupItem={cupItem}
                          isStaffOrder={isStaffOrder}
                        />
                      ))}
                    </div>

                    <div className="order-summary__total">
                      <span className="order-summary__total-label">Celkem:</span>
                      <span className={`order-summary__total-amount ${parseFloat(getTotal()) < 0 ? 'order-summary__total-amount--negative' : ''}`}>
                        {isStaffOrder ? '0,-' : `${getTotal()},-`}
                      </span>
                    </div>

                    <div className="field mt-4">
                      <div className="control">
                        <input
                          type="text"
                          className="input"
                          placeholder="Poznámka"
                          value={orderNote}
                          onChange={(e) => onOrderNoteChange(e.target.value)}
                          maxLength="500"
                        />
                      </div>
                    </div>

                    <div className="level is-mobile">
                      <button
                        onClick={onShowQRCode}
                        className="button is-success is-large is-rounded"
                        disabled={parseFloat(getTotal()) <= 0 || isStaffOrder}
                        style={{ flex: 1 }}
                      >
                        <img src={qrCodeIcon} alt="QR platba" width="32" />
                      </button>
                      {/* Free of charge: internal or PASTELKA (one at a time, tap again to cancel) */}
                      <div className="buttons has-addons free-type-switch" style={{ flex: 1 }}>
                        {Object.entries(FREE_TYPES).map(([type, { label, icon }]) => {
                          const selected = freeType === type;
                          return (
                            <button
                              key={type}
                              type="button"
                              onClick={() => onSelectFreeType(type)}
                              className={`button is-large ${selected ? `${type === 'staff' ? 'is-warning' : 'is-primary'} is-selected` : 'is-light'}`}
                              aria-label={`Zdarma – ${label}`}
                              aria-pressed={selected}
                              title={`Zdarma – ${label}`}
                            >
                              <span className="free-type-switch__icon">{icon}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Editing: how was this order paid? (fixes a wrong record) */}
                    {editingOrder && !isStaffOrder && (
                      <div className="field payment-method-switch">
                        <p className="help mb-1">Zaplaceno</p>
                        <div className="buttons has-addons is-fullwidth">
                          <button
                            type="button"
                            onClick={() => onPaymentMethodChange('cash')}
                            className={`button ${paymentMethod === 'cash' ? 'is-success is-selected has-text-white' : 'is-light'}`}
                          >
                            Hotově
                          </button>
                          <button
                            type="button"
                            onClick={() => onPaymentMethodChange('qr')}
                            className={`button ${paymentMethod === 'qr' ? 'is-success is-selected has-text-white' : 'is-light'}`}
                          >
                            QR
                          </button>
                        </div>
                      </div>
                    )}

                    <div className="buttons">
                      <button
                        onClick={handleCompleteOrder}
                        className="button is-danger is-large is-fullwidth is-rounded order-summary__pay-button has-text-white"
                        disabled={saveDisabled}
                      >
                        {editingOrder ? 'Uložit změny' : 'Dokončit'}
                      </button>
                    </div>
                    {saveDisabled && (
                      <p className="help is-warning has-text-centered">
                        Změny lze uložit až po obnovení připojení.
                      </p>
                    )}

                    <div className="buttons mt-3">
                      {!editingOrder && (
                        <button
                          onClick={onClearCart}
                          className="button is-light is-fullwidth"
                        >
                          Stornovat
                        </button>
                      )}
                      {editingOrder && (
                        <button
                          onClick={onCancelEdit}
                          className="button is-warning is-fullwidth"
                        >
                          Zrušit změny
                        </button>
                      )}
                    </div>
                  </>
                ) : (
                  <div className="order-summary__empty">
                    <p className="has-text-centered has-text-grey">
                      Přidejte položky do objednávky
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Fixed Cart Summary at Bottom */}
      {cart.length > 0 && (
        <div className="cart-summary-fixed">
          <div className="cart-summary-fixed__content">
            <div className="cart-summary-fixed__total" onClick={scrollToCart}>
              <span className="cart-summary-fixed__label">Celkem:</span>
              <span className={`cart-summary-fixed__amount ${parseFloat(getTotal()) < 0 ? 'cart-summary-fixed__amount--negative' : ''}`}>
                {isStaffOrder ? '0,-' : `${getTotal()},-`}
              </span>
            </div>
            <button
              onClick={handleCompleteOrder}
              className="button is-danger is-large is-rounded cart-summary-fixed__pay-button has-text-white"
              disabled={saveDisabled}
            >
              {editingOrder ? 'Uložit' : 'Dokončit'}
            </button>
          </div>
        </div>
      )}

      {/* Payment Confirmation Modal */}
      {showPaymentConfirm && !isStaffOrder && (
        <PaymentConfirmModal
          amount={getTotal()}
          onConfirm={handlePaymentConfirmed}
          onCancel={handlePaymentCancelled}
        />
      )}
    </section>
  );
};

export default POSView;
