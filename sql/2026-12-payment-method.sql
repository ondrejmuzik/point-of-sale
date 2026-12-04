-- How an order was paid: 'cash' or 'qr'
--
-- Lets Statistics split the money taken in into cash (in the box) and QR
-- payments (on the bank account). NULL means unknown: staff orders, and
-- orders made before this change.
--
-- Run this in Supabase: SQL Editor -> New query -> paste -> Run.
-- Run it BEFORE deploying the app version that saves payment_method:
-- without the column, the database rejects every new order.
-- Safe to run more than once.

alter table public.orders
  add column if not exists payment_method text
  check (payment_method in ('cash', 'qr'));
