-- "Order again": each meal can keep a link to the restaurant on Wolt, Uber Eats etc.
-- Row Level Security from the init migration already covers the new column.

alter table public.meals
  add column order_url text
  check (order_url is null or (order_url ~* '^https?://' and char_length(order_url) <= 500));
