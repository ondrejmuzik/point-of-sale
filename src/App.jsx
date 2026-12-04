import React, { useState, useEffect } from 'react';
import { useOrders } from './hooks/useOrders';
import { useCart } from './hooks/useCart';
import { useWakeLock } from './hooks/useWakeLock';
import { useAuth } from './hooks/useAuth';
import { useNetworkStatus } from './hooks/useNetworkStatus';
import { useSyncManager } from './hooks/useSyncManager';
import { useLiveCart } from './hooks/useLiveCart';
import { useHashRoute } from './hooks/useHashRoute';
import Header from './components/ui/Header';
import TabNavigation from './components/ui/TabNavigation';
import POSView from './components/views/POSView';
import OrdersView from './components/views/OrdersView';
import StatisticsView from './components/views/StatisticsView';
import SettingsView from './components/views/SettingsView';
import ConfirmModal from './components/modals/ConfirmModal';
import SuccessMessage from './components/modals/SuccessMessage';
import PaymentQRCode from './components/modals/PaymentQRCode';
import PasswordModal from './components/modals/PasswordModal';
import OfflineBanner from './components/ui/OfflineBanner';
import { freeTypeOf } from './utils/freeType';

const BeveragePOS = () => {
  const [activeTab, setActiveTab] = useHashRoute();
  const [confirmAction, setConfirmAction] = useState(null);
  const [editingOrder, setEditingOrder] = useState(null);
  const [notice, setNotice] = useState(null); // null, or { text, isError }
  const [showQRCode, setShowQRCode] = useState(false); // false, or { orderNumber }
  const [freeType, setFreeType] = useState(null); // null (paid), 'staff' or 'pastelka'
  const isStaffOrder = freeType !== null; // free of charge
  const [orderNote, setOrderNote] = useState('');
  const [currentOrderNumber, setCurrentOrderNumber] = useState(null);
  const [editPaymentMethod, setEditPaymentMethod] = useState('cash'); // 'cash' | 'qr', while editing

  // Authentication
  const { isAuthenticated, login, logout } = useAuth();

  // Keep screen awake on mobile devices
  useWakeLock();

  const {
    orders,
    pendingOrders,
    completedOrders,
    addOrder,
    updateOrder,
    toggleOrderComplete,
    deleteOrder,
    getOrdersForExport,
    purgeAllOrders,
    loadOrders,
    getNextOrderNumber
  } = useOrders();

  // Network status and sync management
  const { isOnline } = useNetworkStatus();
  const { syncPendingOperations, isSyncing, pendingCount } = useSyncManager(loadOrders);

  const {
    cart,
    clickedButton,
    addToCart,
    addCupReturn,
    updateQuantity,
    clearCart,
    getTotal,
    loadCartFromOrder
  } = useCart();

  // "Právě se objednává…": share the cart being built with the serving phone
  // (not while editing an existing order)
  const { liveOrders } = useLiveCart(cart, !editingOrder, freeType);

  // Short message over the screen: success (2 s) or error (4 s)
  const showNotice = (text, isError = false) => {
    setNotice({ text, isError });
    setTimeout(() => setNotice(null), isError ? 4000 : 2000);
  };

  const OFFLINE_ERROR = 'Bez připojení se to nepovedlo. Zkuste to znovu, až bude signál.';

  const requestClearCart = () => {
    setConfirmAction({
      type: 'clearCart',
      message: 'Opravdu chcete zrušit aktuální objednávku?',
      onConfirm: () => {
        clearCart();
        setOrderNote('');
        setConfirmAction(null);
      }
    });
  };

  // paymentMethod: 'qr' when finished from the QR window; otherwise a new
  // order is cash and an edited order uses the switch in the cart.
  // Free orders are not paid: null.
  const completeOrder = async (paymentMethod) => {
    if (cart.length === 0) return;

    let message;

    if (editingOrder) {
      const method = isStaffOrder ? null : (paymentMethod ?? editPaymentMethod);
      try {
        await updateOrder(editingOrder.id, cart, getTotal, freeType, orderNote, method);
      } catch {
        // Keep the cart so the change can be saved again
        showNotice(OFFLINE_ERROR, true);
        return;
      }
      setEditingOrder(null);
      message = 'Objednávka upravena!';
    } else {
      // Number assigned by the database; null when saved offline
      const method = isStaffOrder ? null : (paymentMethod ?? 'cash');
      const orderNumber = await addOrder(cart, getTotal, freeType, orderNote, method);
      message = orderNumber
        ? `Objednávka #${orderNumber} vytvořena!`
        : 'Objednávka uložena offline, číslo dostane po připojení.';
    }

    clearCart();
    setOrderNote('');
    setFreeType(null);
    showNotice(message);
  };

  // "Zaplaceno QR" in the QR window: finish (or save) the order as paid by QR
  const completeOrderPaidByQR = async () => {
    setShowQRCode(false);
    await completeOrder('qr');
    document.querySelector('.tab-navigation')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  // Fetch the order number right before showing the QR code, so the payment
  // reference is as fresh as possible. Edited orders keep their own number.
  // Offline (or if the lookup fails) the QR is shown without a number.
  const showPaymentQRCode = async () => {
    let orderNumber = null;
    if (editingOrder) {
      orderNumber = editingOrder.order_number;
    } else if (isOnline) {
      orderNumber = await getNextOrderNumber();
    }
    setShowQRCode({ orderNumber });
  };

  // Close or reopen an order
  const requestToggleOrder = async (orderId) => {
    try {
      await toggleOrderComplete(orderId);
    } catch {
      showNotice(OFFLINE_ERROR, true);
    }
  };

  const requestDeleteOrder = (order) => {
    setConfirmAction({
      type: 'deleteOrder',
      message: `Smazat objednávku #${order.order_number}? Toto je nevratná operace.`,
      onConfirm: async () => {
        setConfirmAction(null);
        try {
          await deleteOrder(order.id);
        } catch {
          showNotice(OFFLINE_ERROR, true);
        }
      }
    });
  };

  const editOrder = (order) => {
    setEditingOrder(order);
    setOrderNote(order.note || '');
    setFreeType(freeTypeOf(order));
    // Unknown (orders from before payment methods were recorded) counts as cash
    setEditPaymentMethod(order.payment_method === 'qr' ? 'qr' : 'cash');
    loadCartFromOrder(order);
    setActiveTab('pos');

    // Scroll to cart on mobile after a short delay to allow tab transition
    setTimeout(() => {
      const cartElement = document.querySelector('.order-summary');
      if (cartElement) {
        cartElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 100);
  };

  const cancelEdit = () => {
    setEditingOrder(null);
    setOrderNote('');
    setFreeType(null);
    clearCart();
  };

  // Auto-sync when connection returns
  useEffect(() => {
    if (isOnline && pendingCount > 0) {
      syncPendingOperations();
    }
  }, [isOnline, pendingCount, syncPendingOperations]);

  // Load next order number when cart has items
  useEffect(() => {
    const loadOrderNumber = async () => {
      if (cart.length > 0 && !editingOrder && isOnline) {
        const nextNum = await getNextOrderNumber();
        setCurrentOrderNumber(nextNum);
      } else {
        setCurrentOrderNumber(null);
      }
    };
    loadOrderNumber();
  }, [cart.length, editingOrder, isOnline, getNextOrderNumber]);

  // Show password modal if not authenticated
  if (!isAuthenticated) {
    return <PasswordModal onSubmit={login} />;
  }

  return (
    <div className="app has-background-light">
      <Header onSettingsClick={() => setActiveTab('settings')} />

      {!isOnline && (
        <OfflineBanner
          pendingCount={pendingCount}
          isSyncing={isSyncing}
          onManualSync={syncPendingOperations}
        />
      )}

      <TabNavigation
        activeTab={activeTab}
        onTabChange={setActiveTab}
        pendingCount={pendingOrders.length}
      />

      {confirmAction && (
        <ConfirmModal
          message={confirmAction.message}
          onCancel={() => setConfirmAction(null)}
          onConfirm={confirmAction.onConfirm}
        />
      )}

      {notice && (
        <SuccessMessage message={notice.text} isError={notice.isError} />
      )}

      {showQRCode && (
        <PaymentQRCode
          amount={parseFloat(getTotal())}
          orderNumber={showQRCode.orderNumber}
          onClose={() => setShowQRCode(false)}
          onPaidByQR={completeOrderPaidByQR}
          isEditing={!!editingOrder}
        />
      )}

      {activeTab === 'pos' && (
        <POSView
          orderNumber={currentOrderNumber}
          editingOrder={editingOrder}
          cart={cart}
          clickedButton={clickedButton}
          orderNote={orderNote}
          onOrderNoteChange={setOrderNote}
          onAddToCart={addToCart}
          onAddCupReturn={addCupReturn}
          onUpdateQuantity={updateQuantity}
          onClearCart={requestClearCart}
          onCancelEdit={cancelEdit}
          onCompleteOrder={completeOrder}
          onShowQRCode={showPaymentQRCode}
          getTotal={getTotal}
          isStaffOrder={isStaffOrder}
          freeType={freeType}
          onSelectFreeType={(type) => setFreeType(prev => (prev === type ? null : type))}
          isOnline={isOnline}
          paymentMethod={editPaymentMethod}
          onPaymentMethodChange={setEditPaymentMethod}
        />
      )}

      {activeTab === 'orders' && (
        <OrdersView
          pendingOrders={pendingOrders}
          completedOrders={completedOrders}
          onEditOrder={editOrder}
          onCompleteOrder={(order) => requestToggleOrder(order.id)}
          onReopenOrder={requestToggleOrder}
          onDeleteOrder={requestDeleteOrder}
          isOnline={isOnline}
          liveOrders={liveOrders}
        />
      )}

      {activeTab === 'stats' && (
        <StatisticsView orders={orders} />
      )}

      {activeTab === 'settings' && (
        <SettingsView
          orders={orders}
          getOrdersForExport={getOrdersForExport}
          purgeAllOrders={purgeAllOrders}
          onLogout={logout}
          isOnline={isOnline}
        />
      )}
    </div>
  );
};

export default BeveragePOS;
