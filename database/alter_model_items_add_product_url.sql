alter table public.model_items
  add column if not exists product_url text
  check (product_url is null or product_url ~* '^https?://[^[:space:]]+$');

alter table public.model_items alter column status set default 'preorder';
