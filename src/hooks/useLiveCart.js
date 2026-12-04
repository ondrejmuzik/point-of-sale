import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '../lib/supabase';
import { products } from '../constants/products';
import { generateToken } from '../utils/crypto';

/**
 * "Právě se objednává…": shares the cart being built on the selling phone with
 * the serving phone, so drinks can be prepared before the order is finished.
 *
 * Uses Supabase Realtime Broadcast only — nothing is saved in the database.
 * If the connection fails, the preview simply doesn't appear.
 */

const CHANNEL = 'live_cart';
const HEARTBEAT_MS = 10000; // re-send the current cart while an order is in progress
const STALE_MS = 30000; // hide a cart not heard from for this long (seller offline)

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
 * @param {string|null} freeType - null (paid), 'staff' or 'pastelka'
 * @returns {{ liveOrders: Array }} carts being built on other devices: { id, items, freeType }
 */
export const useLiveCart = (cart, enabled, freeType = null) => {
  const channelRef = useRef(null);
  const stateRef = useRef({ status: 'idle', items: [], freeType: null });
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
              freeType: payload.freeType ?? null,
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
    stateRef.current = items.length > 0
      ? { status: 'building', items, freeType }
      : { status: 'idle', items: [], freeType: null };
    send();
  }, [itemsKey, freeType, send]);

  const liveOrders = Object.entries(others).map(([id, value]) => ({
    id,
    items: value.items,
    freeType: value.freeType
  }));

  return { liveOrders };
};
