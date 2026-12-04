-- Which kind of free order: 'staff' (internal) or 'pastelka'
--
-- is_staff_order stays true for every free order (it keeps them out of
-- revenue and the till). free_type tells the two kinds apart in Statistics.
-- NULL on a free order means internal (orders made before this change).
--
-- Run this in Supabase: SQL Editor -> New query -> paste -> Run.
-- Run it BEFORE deploying the app version that saves free_type:
-- without the column, the database rejects every new order.
-- Safe to run more than once.

alter table public.orders
  add column if not exists free_type text
  check (free_type in ('staff', 'pastelka'));
