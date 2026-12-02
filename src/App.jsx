import React, { useState, useEffect } from 'react';
import { useOrders } from './hooks/useOrders';
import { useCart } from './hooks/useCart';
import { useWakeLock } from './hooks/useWakeLock';
import { useAuth } from './hooks/useAuth';
import { useNetworkStatus } from './hooks/useNetworkStatus';
import { useSyncManager } from './hooks/useSyncManager';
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

const BeveragePOS = () => {
  const [activeTab, setActiveTab] = useState('pos');
  const [confirmAction, setConfirmAction] = useState(null);
  const [editingOrder, setEditingOrder] = useState(null);
  const [showSuccess, setShowSuccess] = useState(false);
  const [showQRCode, setShowQRCode] = useState(false); // false, or { orderNumber }
  const [isStaffOrder, setIsStaffOrder] = useState(false);
  const [orderNote, setOrderNote] = useState('');
  const [currentOrderNumber, setCurrentOrderNumber] = useState(null);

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
    updateOrderNote,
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

  const completeOrder = async () => {
    if (cart.length === 0) return;

    let message;

    if (editingOrder) {
      await updateOrder(editingOrder.id, cart, getTotal, isStaffOrder, orderNote);
      setEditingOrder(null);
      message = 'Objednávka upravena!';
    } else {
      // Number assigned by the database; null when saved offline
      const orderNumber = await addOrder(cart, getTotal, isStaffOrder, orderNote);
      message = orderNumber
        ? `Objednávka #${orderNumber} vytvořena!`
        : 'Objednávka uložena offline, číslo dostane po připojení.';
    }

    clearCart();
    setOrderNote('');
    setIsStaffOrder(false);
    setShowSuccess(message);
    setTimeout(() => setShowSuccess(false), 2000);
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

  const requestCompleteOrder = async (order) => {
    await toggleOrderComplete(order.id);
  };

  const requestDeleteOrder = (order) => {
    setConfirmAction({
      type: 'deleteOrder',
      message: `Smazat objednávku #${order.order_number}? Toto je nevratná operace.`,
      onConfirm: async () => {
        await deleteOrder(order.id);
        setConfirmAction(null);
      }
    });
  };

  const editOrder = (order) => {
    setEditingOrder(order);
    setOrderNote(order.note || '');
    setIsStaffOrder(order.is_staff_order || false);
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

      {showSuccess && (
        <SuccessMessage message={showSuccess} />
      )}

      {showQRCode && (
        <PaymentQRCode
          amount={parseFloat(getTotal())}
          orderNumber={showQRCode.orderNumber}
          onClose={() => setShowQRCode(false)}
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
          onToggleStaffOrder={() => setIsStaffOrder(!isStaffOrder)}
          isOnline={isOnline}
        />
      )}

      {activeTab === 'orders' && (
        <OrdersView
          pendingOrders={pendingOrders}
          completedOrders={completedOrders}
          onEditOrder={editOrder}
          onCompleteOrder={requestCompleteOrder}
          onReopenOrder={toggleOrderComplete}
          onDeleteOrder={requestDeleteOrder}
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
