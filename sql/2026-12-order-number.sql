-- Order numbers assigned by the database
--
-- Every new order gets (highest existing order_number + 1), the same rule the
-- app used before, but now inside the database, one insert at a time. Two
-- devices saving at the same moment can no longer get the same number.
-- Numbering starts again at 1 after the orders are purged.
--
-- Run this in Supabase: SQL Editor -> New query -> paste -> Run.
-- Run it AFTER purging last year's orders (they contain duplicate numbers,
-- which the unique constraint below would reject) and BEFORE deploying the
-- app version that leaves order_number empty.
-- Safe to run more than once.

create or replace function public.assign_order_number()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  -- Only one insert at a time may compute the next number; the lock is
  -- released when the inserting transaction ends.
  perform pg_advisory_xact_lock(hashtext('public.orders.order_number'));

  select coalesce(max(order_number), 0) + 1
    into new.order_number
    from public.orders;

  return new;
end;
$$;

drop trigger if exists assign_order_number on public.orders;

create trigger assign_order_number
  before insert on public.orders
  for each row
  execute function public.assign_order_number();

-- Safety net: the database refuses a repeated order number.
alter table public.orders
  drop constraint if exists orders_order_number_key;

alter table public.orders
  add constraint orders_order_number_key unique (order_number);

-- The unique constraint has its own index; the old one is no longer needed.
drop index if exists public.idx_orders_order_number;
