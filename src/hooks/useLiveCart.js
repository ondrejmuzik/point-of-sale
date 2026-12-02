import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '../lib/supabase';
import { products } from '../constants/products';
import { generateToken } from '../utils/crypto';

/**
 * "Aktuální objednávka": shares the cart being built on the selling phone with
 * the serving phone, so drinks can be prepared before the order is finished.
 *
 * Uses Supabase Realtime Broadcast only — nothing is saved in the database.
 * If the connection fails, the preview simply doesn't appear.
 */

const CHANNEL = 'live_cart';
const HEARTBEAT_MS = 10000; // re-send the current cart while an order is in progress
const STALE_MS = 30000; // hide a cart not heard from for this long (seller offline)
const CANCELLED_SHOW_MS = 5000; // how long "Zrušeno" stays visible

// One id per open app, so several selling devices don't overwrite each other
const deviceId = generateToken().slice(0, 12);

// What the server needs to prepare: drinks and extra empty cups,
// in product order (cups that come with drinks and cup returns are left out)
const ITEM_ORDER = [...products.map(product => product.id), 'cup-extra'];

const summarizeCart = (cart) =>
  cart
    .filter(item => ITEM_ORDER.includes(item.id) && item.quantity > 0)
    .sort((a, b) => ITEM_ORDER.indexOf(a.id) - ITEM_ORDER.indexOf(b.id))
    .map(item => ({ name: item.name, quantity: item.quantity }));

/**
 * @param {Array} cart - the cart on this device
 * @param {boolean} enabled - share this cart (false while editing an existing order)
 * @returns {{ liveOrders: Array, announceCancelled: Function }}
 *   liveOrders: carts from other devices: { id, status: 'building'|'cancelled', items }
 *   announceCancelled(cart): call before clearing a cancelled cart
 */
export const useLiveCart = (cart, enabled) => {
  const channelRef = useRef(null);
  const stateRef = useRef({ status: 'idle', items: [] });
  const cancelledRef = useRef(null);
  const [cancelTick, setCancelTick] = useState(0);
  const [others, setOthers] = useState({});

  const send = useCallback(() => {
    const channel = channelRef.current;
    if (!channel || channel.state !== 'joined') return;
    channel.send({
      type: 'broadcast',
      event: 'cart',
      payload: { deviceId, ...stateRef.current }
    });
  }, []);

  // Join the channel, answer newcomers, keep sending while an order is open
  useEffect(() => {
    const channel = supabase.channel(CHANNEL);
    channelRef.current = channel;

    channel
      .on('broadcast', { event: 'cart' }, ({ payload }) => {
        setOthers(prev => {
          const next = { ...prev };
          if (payload.status === 'idle') {
            delete next[payload.deviceId];
          } else {
            next[payload.deviceId] = {
              status: payload.status,
              items: payload.items,
              receivedAt: Date.now()
            };
          }
          return next;
        });
      })
      .on('broadcast', { event: 'hello' }, () => {
        // A device just connected: tell it what we're doing right now
        if (stateRef.current.status !== 'idle') send();
      })
      .subscribe(status => {
        if (status === 'SUBSCRIBED') {
          channel.send({ type: 'broadcast', event: 'hello', payload: {} });
          if (stateRef.current.status !== 'idle') send();
        }
      });

    const timer = setInterval(() => {
      if (stateRef.current.status !== 'idle') send();

      setOthers(prev => {
        const now = Date.now();
        const fresh = Object.entries(prev).filter(([, value]) => now - value.receivedAt < STALE_MS);
        return fresh.length === Object.keys(prev).length ? prev : Object.fromEntries(fresh);
      });
    }, HEARTBEAT_MS);

    return () => {
      clearInterval(timer);
      channelRef.current = null;
      supabase.removeChannel(channel);
    };
  }, [send]);

  // Send this device's cart whenever it changes
  const itemsKey = JSON.stringify(enabled ? summarizeCart(cart) : []);

  useEffect(() => {
    const items = JSON.parse(itemsKey);

    if (items.length > 0) {
      cancelledRef.current = null; // a new order replaces "Zrušeno"
      stateRef.current = { status: 'building', items };
    } else if (cancelledRef.current) {
      stateRef.current = { status: 'cancelled', items: cancelledRef.current };
    } else {
      stateRef.current = { status: 'idle', items: [] };
    }
    send();
  }, [itemsKey, cancelTick, send]);

  const announceCancelled = useCallback((cancelledCart) => {
    const items = summarizeCart(cancelledCart);
    if (items.length === 0) return;

    cancelledRef.current = items;
    setCancelTick(tick => tick + 1);

    setTimeout(() => {
      if (cancelledRef.current === items) {
        cancelledRef.current = null;
        setCancelTick(tick => tick + 1);
      }
    }, CANCELLED_SHOW_MS);
  }, []);

  const liveOrders = Object.entries(others).map(([id, value]) => ({
    id,
    status: value.status,
    items: value.items
  }));

  return { liveOrders, announceCancelled };
};
