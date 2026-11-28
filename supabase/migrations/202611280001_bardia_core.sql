-- Bardia Photo Lab MVP schema. Additive only; no existing project tables or
-- storage buckets were present before this migration.

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.admin_users (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid not null unique references auth.users(id) on delete cascade,
  username text not null unique check (username = lower(username) and length(username) between 3 and 48),
  full_name text not null check (length(trim(full_name)) between 2 and 120),
  role text not null default 'owner' check (role in ('owner', 'admin', 'operator')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  last_login_at timestamptz
);

create table public.admin_bootstrap_state (
  id smallint primary key default 1 check (id = 1),
  consumed_at timestamptz,
  consumed_by uuid references public.admin_users(id) on delete set null
);
insert into public.admin_bootstrap_state (id) values (1) on conflict (id) do nothing;

create table public.product_categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text,
  position integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.product_categories(id) on delete set null,
  slug text not null unique,
  name text not null,
  description text not null default '',
  status text not null default 'draft' check (status in ('draft', 'active', 'archived')),
  is_published boolean not null default false,
  requires_configuration boolean not null default true,
  requires_quote boolean not null default true,
  base_price_toman bigint check (base_price_toman is null or base_price_toman >= 0),
  specifications jsonb not null default '{}'::jsonb,
  image_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (requires_quote or base_price_toman is not null)
);
create index products_category_idx on public.products(category_id);
create index products_visible_idx on public.products(is_published, status);

create table public.materials (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text,
  is_configured boolean not null default false,
  is_active boolean not null default false,
  specifications jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  name text not null,
  option_values jsonb not null default '{}'::jsonb,
  price_delta_toman bigint check (price_delta_toman is null or price_delta_toman >= 0),
  is_configured boolean not null default false,
  is_active boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (product_id, name)
);
create index product_variants_product_idx on public.product_variants(product_id, is_active);

create table public.pricing_rules (
  id uuid primary key default gen_random_uuid(),
  product_id uuid references public.products(id) on delete cascade,
  rule_name text not null,
  rule_type text not null check (rule_type in ('fixed', 'per_unit', 'per_page', 'formula')),
  conditions jsonb not null default '{}'::jsonb,
  amount_toman bigint check (amount_toman is null or amount_toman >= 0),
  is_configured boolean not null default false,
  is_active boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.customers (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  phone text not null,
  normalized_phone text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index customers_phone_idx on public.customers(normalized_phone);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  customer_id uuid not null references public.customers(id) on delete restrict,
  status text not null default 'received' check (status in ('received', 'files_uploaded', 'technical_review', 'awaiting_customer_approval', 'ready_for_production', 'printing', 'finishing', 'quality_control', 'packaging', 'shipped', 'delivered', 'rejected', 'cancelled')),
  payment_status text not null default 'pending' check (payment_status in ('pending', 'awaiting_confirmation', 'paid', 'failed', 'refunded', 'manual_review')),
  total_price_toman bigint check (total_price_toman is null or total_price_toman >= 0),
  price_confirmed boolean not null default false,
  guest_token_hash text not null,
  delivery_city text not null default 'مشهد',
  delivery_address text not null,
  postal_code text,
  internal_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (not price_confirmed or total_price_toman is not null)
);
create index orders_created_idx on public.orders(created_at desc);
create index orders_status_idx on public.orders(status, created_at desc);
create index orders_customer_idx on public.orders(customer_id, created_at desc);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_slug text not null,
  product_name text not null,
  quantity integer not null check (quantity between 1 and 500),
  configuration jsonb not null default '{}'::jsonb,
  unit_price_toman bigint check (unit_price_toman is null or unit_price_toman >= 0),
  created_at timestamptz not null default now()
);
create index order_items_order_idx on public.order_items(order_id);

create table public.order_files (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  storage_bucket text not null default 'customer-originals' check (storage_bucket in ('customer-originals', 'order-previews')),
  storage_path text not null unique,
  original_filename text not null,
  mime_type text not null,
  file_size_bytes bigint not null check (file_size_bytes > 0),
  upload_status text not null default 'authorized' check (upload_status in ('authorized', 'uploading', 'uploaded', 'failed', 'removed')),
  processing_status text not null default 'pending' check (processing_status in ('pending', 'queued', 'processing', 'complete', 'failed')),
  created_at timestamptz not null default now(),
  uploaded_at timestamptz
);
create index order_files_order_idx on public.order_files(order_id, created_at);

create table public.file_checks (
  id uuid primary key default gen_random_uuid(),
  order_file_id uuid not null references public.order_files(id) on delete cascade,
  check_name text not null,
  check_status text not null check (check_status in ('pending', 'passed', 'warning', 'failed')),
  result jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  provider text not null default 'manual' check (provider in ('manual', 'gateway')),
  status text not null default 'pending' check (status in ('pending', 'initiated', 'succeeded', 'failed', 'refunded', 'manual_review')),
  amount_toman bigint check (amount_toman is null or amount_toman >= 0),
  provider_reference text,
  confirmed_by uuid references public.admin_users(id) on delete set null,
  confirmed_at timestamptz,
  created_at timestamptz not null default now(),
  check (status <> 'succeeded' or (amount_toman is not null and confirmed_at is not null))
);
create index payments_order_idx on public.payments(order_id, created_at desc);

create table public.production_events (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  status text not null,
  note text,
  actor_id uuid references public.admin_users(id) on delete set null,
  occurred_at timestamptz not null default now()
);
create index production_events_order_idx on public.production_events(order_id, occurred_at desc);

create table public.shipments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  carrier text,
  tracking_number text,
  shipped_at timestamptz,
  delivered_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.partnership_inquiries (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text not null,
  message text not null default '',
  status text not null default 'new' check (status in ('new', 'contacted', 'accepted', 'declined')),
  created_at timestamptz not null default now()
);
create index partnership_inquiries_created_idx on public.partnership_inquiries(created_at desc);

create table public.content_blocks (
  id uuid primary key default gen_random_uuid(),
  block_key text not null unique,
  title text,
  body text,
  payload jsonb not null default '{}'::jsonb,
  is_published boolean not null default false,
  updated_by uuid references public.admin_users(id) on delete set null,
  updated_at timestamptz not null default now()
);

create table public.system_settings (
  setting_key text primary key,
  setting_value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table public.admin_audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.admin_users(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index admin_audit_logs_created_idx on public.admin_audit_logs(created_at desc);

create table public.auth_rate_limits (
  key_hash text primary key,
  attempt_count integer not null default 0,
  window_started_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.is_bardia_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.admin_users
    where auth_user_id = auth.uid() and is_active = true
  );
$$;
revoke all on function public.is_bardia_admin() from public, anon;
grant execute on function public.is_bardia_admin() to authenticated;

create or replace function public.create_guest_order(
  p_order_number text,
  p_customer_name text,
  p_phone text,
  p_normalized_phone text,
  p_delivery_city text,
  p_delivery_address text,
  p_postal_code text,
  p_guest_token_hash text,
  p_items jsonb
)
returns table(order_id uuid, order_number text)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_customer_id uuid;
  v_order_id uuid;
begin
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) < 1 or jsonb_array_length(p_items) > 12 then
    raise exception 'invalid order items';
  end if;

  insert into public.customers (full_name, phone, normalized_phone)
  values (trim(p_customer_name), p_phone, p_normalized_phone)
  returning id into v_customer_id;

  insert into public.orders (
    order_number, customer_id, guest_token_hash, delivery_city, delivery_address, postal_code,
    status, payment_status, total_price_toman, price_confirmed
  ) values (
    p_order_number, v_customer_id, p_guest_token_hash, trim(p_delivery_city), trim(p_delivery_address), nullif(trim(p_postal_code), ''),
    'received', 'pending', null, false
  ) returning id into v_order_id;

  insert into public.order_items (order_id, product_id, product_slug, product_name, quantity, configuration, unit_price_toman)
  select
    v_order_id,
    p.id,
    item.value ->> 'product_slug',
    item.value ->> 'product_name',
    (item.value ->> 'quantity')::integer,
    coalesce(item.value -> 'configuration', '{}'::jsonb),
    null
  from jsonb_array_elements(p_items) as item(value)
  left join public.products p on p.slug = item.value ->> 'product_slug';

  insert into public.production_events (order_id, status, note)
  values (v_order_id, 'received', 'درخواست مهمان ثبت شد؛ قیمت و مشخصات نیازمند تأیید لابراتوار است.');

  insert into public.payments (order_id, provider, status, amount_toman)
  values (v_order_id, 'manual', 'pending', null);

  return query select v_order_id, p_order_number;
end;
$$;
revoke all on function public.create_guest_order(text, text, text, text, text, text, text, text, jsonb) from public, anon, authenticated;
grant execute on function public.create_guest_order(text, text, text, text, text, text, text, text, jsonb) to service_role;

create or replace function public.consume_admin_bootstrap(
  p_auth_user_id uuid,
  p_username text,
  p_full_name text
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_consumed_at timestamptz;
  v_admin_id uuid;
begin
  select consumed_at into v_consumed_at
  from public.admin_bootstrap_state where id = 1 for update;
  if not found then
    raise exception 'bootstrap state is missing';
  end if;
  if v_consumed_at is not null or exists (select 1 from public.admin_users) then
    return false;
  end if;

  insert into public.admin_users (auth_user_id, username, full_name, role, is_active)
  values (p_auth_user_id, lower(trim(p_username)), trim(p_full_name), 'owner', true)
  returning id into v_admin_id;

  update public.admin_bootstrap_state
  set consumed_at = now(), consumed_by = v_admin_id
  where id = 1 and consumed_at is null;

  if not found then
    raise exception 'bootstrap state already consumed';
  end if;
  return true;
end;
$$;
revoke all on function public.consume_admin_bootstrap(uuid, text, text) from public, anon, authenticated;
grant execute on function public.consume_admin_bootstrap(uuid, text, text) to service_role;

create or replace function public.admin_update_order(
  p_order_id uuid,
  p_new_status text default null,
  p_note text default null,
  p_payment_status text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor_id uuid;
  v_old_status text;
  v_old_payment_status text;
  v_price bigint;
  v_price_confirmed boolean;
  v_payment_id uuid;
  v_payment_status text;
begin
  select id into v_actor_id
  from public.admin_users
  where auth_user_id = auth.uid() and is_active = true;
  if v_actor_id is null then raise exception 'administrator required'; end if;

  if p_new_status is not null and p_new_status not in (
    'received', 'files_uploaded', 'technical_review', 'awaiting_customer_approval',
    'ready_for_production', 'printing', 'finishing', 'quality_control', 'packaging',
    'shipped', 'delivered', 'rejected', 'cancelled'
  ) then raise exception 'invalid order status'; end if;
  if p_payment_status is not null and p_payment_status not in (
    'pending', 'awaiting_confirmation', 'paid', 'failed', 'refunded', 'manual_review'
  ) then raise exception 'invalid payment status'; end if;

  select status, payment_status, total_price_toman, price_confirmed
  into v_old_status, v_old_payment_status, v_price, v_price_confirmed
  from public.orders where id = p_order_id for update;
  if not found then raise exception 'order not found'; end if;
  if p_payment_status = 'paid' and (not v_price_confirmed or v_price is null) then
    raise exception 'a confirmed quote is required before payment reconciliation';
  end if;

  update public.orders set
    status = coalesce(p_new_status, status),
    payment_status = coalesce(p_payment_status, payment_status),
    internal_note = case when nullif(trim(p_note), '') is null then internal_note
      else concat_ws(E'\\n', nullif(internal_note, ''), to_char(now() at time zone 'Asia/Tehran', 'YYYY-MM-DD HH24:MI'), trim(p_note)) end,
    updated_at = now()
  where id = p_order_id;

  if p_new_status is not null and p_new_status is distinct from v_old_status then
    insert into public.production_events (order_id, status, note, actor_id)
    values (p_order_id, p_new_status, nullif(trim(p_note), ''), v_actor_id);
  end if;

  if p_payment_status is not null and p_payment_status is distinct from v_old_payment_status then
    v_payment_status := case p_payment_status
      when 'paid' then 'succeeded'
      when 'awaiting_confirmation' then 'initiated'
      else p_payment_status
    end;
    select id into v_payment_id from public.payments where order_id = p_order_id order by created_at desc limit 1 for update;
    if v_payment_id is null then
      insert into public.payments (order_id, provider, status, amount_toman, confirmed_by, confirmed_at)
      values (p_order_id, 'manual', v_payment_status,
        case when p_payment_status in ('paid', 'refunded') then v_price else null end,
        case when p_payment_status in ('paid', 'failed', 'refunded', 'manual_review') then v_actor_id else null end,
        case when p_payment_status in ('paid', 'failed', 'refunded') then now() else null end);
    else
      update public.payments set
        status = v_payment_status,
        amount_toman = case when p_payment_status in ('paid', 'refunded') then v_price else amount_toman end,
        confirmed_by = case when p_payment_status in ('paid', 'failed', 'refunded', 'manual_review') then v_actor_id else confirmed_by end,
        confirmed_at = case when p_payment_status in ('paid', 'failed', 'refunded') then now() else confirmed_at end
      where id = v_payment_id;
    end if;
  end if;

  insert into public.admin_audit_logs (actor_id, action, entity_type, entity_id, details)
  values (v_actor_id, 'order_updated', 'order', p_order_id::text,
    jsonb_build_object('from_status', v_old_status, 'to_status', coalesce(p_new_status, v_old_status),
      'from_payment_status', v_old_payment_status, 'to_payment_status', coalesce(p_payment_status, v_old_payment_status)));

  return jsonb_build_object('order_id', p_order_id, 'status', coalesce(p_new_status, v_old_status),
    'payment_status', coalesce(p_payment_status, v_old_payment_status));
end;
$$;
revoke all on function public.admin_update_order(uuid, text, text, text) from public, anon;
grant execute on function public.admin_update_order(uuid, text, text, text) to authenticated;

create or replace function public.consume_rate_limit(
  p_key_hash text,
  p_limit integer default 8,
  p_window_seconds integer default 600
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count integer;
  v_started timestamptz;
begin
  select attempt_count, window_started_at into v_count, v_started
  from public.auth_rate_limits where key_hash = p_key_hash for update;

  if not found then
    insert into public.auth_rate_limits (key_hash, attempt_count, window_started_at)
    values (p_key_hash, 1, now());
    return false;
  end if;

  if v_started + make_interval(secs => p_window_seconds) <= now() then
    update public.auth_rate_limits set attempt_count = 1, window_started_at = now(), updated_at = now()
    where key_hash = p_key_hash;
    return false;
  end if;

  update public.auth_rate_limits set attempt_count = v_count + 1, updated_at = now()
  where key_hash = p_key_hash;
  return v_count + 1 > p_limit;
end;
$$;
revoke all on function public.consume_rate_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.consume_rate_limit(text, integer, integer) to service_role;

-- Seed only draft catalog entries. Real variants and pricing must be supplied
-- and approved by the laboratory before a product is published.
insert into public.product_categories (slug, name, description, position)
values
  ('prints', 'چاپ عکس', 'چاپ عکس‌های شخصی؛ مشخصات در انتظار تأیید لابراتوار.', 1),
  ('boards', 'تخته‌شاسی', 'محصول تخته‌شاسی؛ ابعاد و متریال در انتظار پیکربندی.', 2),
  ('albums', 'آلبوم و فتوبوک', 'آلبوم عکس؛ گزینه‌های جلد و صفحه در انتظار پیکربندی.', 3)
on conflict (slug) do nothing;

insert into public.products (category_id, slug, name, description, status, is_published, requires_configuration, requires_quote, base_price_toman, specifications)
select c.id, seed.slug, seed.name, seed.description, 'draft', false, true, true, null, '{"configuration_required": true}'::jsonb
from public.product_categories c
join (values
  ('prints', 'photo-prints', 'چاپ عکس', 'پیش‌نویس محصول؛ ابعاد، کاغذ و قیمت باید توسط لابراتوار تعیین شوند.'),
  ('boards', 'photo-boards', 'تخته‌شاسی', 'پیش‌نویس محصول؛ ابعاد، متریال، روش نصب و قیمت باید تعیین شوند.'),
  ('albums', 'photo-albums', 'آلبوم عکس', 'پیش‌نویس محصول؛ اندازه، تعداد صفحه، جلد و قیمت باید تعیین شوند.')
) as seed(category_slug, slug, name, description) on seed.category_slug = c.slug
on conflict (slug) do nothing;

-- Enable RLS on every application table. Public browsing is limited to
-- products explicitly activated by an administrator; orders and original
-- files are never directly readable by the anonymous browser role.
alter table public.profiles enable row level security;
alter table public.admin_users enable row level security;
alter table public.admin_bootstrap_state enable row level security;
alter table public.product_categories enable row level security;
alter table public.products enable row level security;
alter table public.materials enable row level security;
alter table public.product_variants enable row level security;
alter table public.pricing_rules enable row level security;
alter table public.customers enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_files enable row level security;
alter table public.file_checks enable row level security;
alter table public.payments enable row level security;
alter table public.production_events enable row level security;
alter table public.shipments enable row level security;
alter table public.partnership_inquiries enable row level security;
alter table public.content_blocks enable row level security;
alter table public.system_settings enable row level security;
alter table public.admin_audit_logs enable row level security;
alter table public.auth_rate_limits enable row level security;

create policy "profile owner can read" on public.profiles for select to authenticated using (id = auth.uid());
create policy "profile owner can update" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
create policy "admins can manage profiles" on public.profiles for all to authenticated using (public.is_bardia_admin()) with check (public.is_bardia_admin());

create policy "admin can read own admin identity" on public.admin_users for select to authenticated using (auth_user_id = auth.uid() or public.is_bardia_admin());
create policy "admins can manage admin users" on public.admin_users for all to authenticated using (public.is_bardia_admin()) with check (public.is_bardia_admin());

create policy "public reads active categories" on public.product_categories for select to anon, authenticated using (is_active = true);
create policy "admins manage categories" on public.product_categories for all to authenticated using (public.is_bardia_admin()) with check (public.is_bardia_admin());

create policy "public reads published products" on public.products for select to anon, authenticated using (is_published = true and status = 'active');
create policy "admins manage products" on public.products for all to authenticated using (public.is_bardia_admin()) with check (public.is_bardia_admin());

create policy "public reads active variants of published products" on public.product_variants for select to anon, authenticated using (is_active = true and exists (select 1 from public.products p where p.id = product_id and p.is_published = true and p.status = 'active'));
create policy "admins manage variants" on public.product_variants for all to authenticated using (public.is_bardia_admin()) with check (public.is_bardia_admin());
create policy "admins manage materials" on public.materials for all to authenticated using (public.is_bardia_admin()) with check (public.is_bardia_admin());
create policy "admins manage pricing rules" on public.pricing_rules for all to authenticated using (public.is_bardia_admin()) with check (public.is_bardia_admin());

create policy "admins manage customers" on public.customers for all to authenticated using (public.is_bardia_admin()) with check (public.is_bardia_admin());
create policy "admins manage orders" on public.orders for all to authenticated using (public.is_bardia_admin()) with check (public.is_bardia_admin());
create policy "admins manage order items" on public.order_items for all to authenticated using (public.is_bardia_admin()) with check (public.is_bardia_admin());
create policy "admins manage order file metadata" on public.order_files for all to authenticated using (public.is_bardia_admin()) with check (public.is_bardia_admin());
create policy "admins manage file checks" on public.file_checks for all to authenticated using (public.is_bardia_admin()) with check (public.is_bardia_admin());
create policy "admins manage payments" on public.payments for all to authenticated using (public.is_bardia_admin()) with check (public.is_bardia_admin());
create policy "admins read production events" on public.production_events for select to authenticated using (public.is_bardia_admin());
create policy "admins append production events" on public.production_events for insert to authenticated with check (public.is_bardia_admin());
create policy "admins read shipments" on public.shipments for select to authenticated using (public.is_bardia_admin());
create policy "admins manage partnership inquiries" on public.partnership_inquiries for all to authenticated using (public.is_bardia_admin()) with check (public.is_bardia_admin());
create policy "public reads published content blocks" on public.content_blocks for select to anon, authenticated using (is_published = true);
create policy "admins manage content blocks" on public.content_blocks for all to authenticated using (public.is_bardia_admin()) with check (public.is_bardia_admin());
create policy "admins read system settings" on public.system_settings for select to authenticated using (public.is_bardia_admin());
create policy "admins read audit logs" on public.admin_audit_logs for select to authenticated using (public.is_bardia_admin());
create policy "admins append audit logs" on public.admin_audit_logs for insert to authenticated with check (public.is_bardia_admin());

-- Buckets are private unless a deliberately public gallery is approved.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('customer-originals', 'customer-originals', false, 26214400, array['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/heic']),
  ('order-previews', 'order-previews', false, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'image/avif']),
  ('product-gallery', 'product-gallery', true, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'image/avif'])
on conflict (id) do nothing;

create policy "admins read private order assets" on storage.objects for select to authenticated using (bucket_id in ('customer-originals', 'order-previews') and public.is_bardia_admin());
create policy "admins insert product gallery" on storage.objects for insert to authenticated with check (bucket_id = 'product-gallery' and public.is_bardia_admin());
create policy "admins update product gallery" on storage.objects for update to authenticated using (bucket_id = 'product-gallery' and public.is_bardia_admin()) with check (bucket_id = 'product-gallery' and public.is_bardia_admin());
create policy "admins delete product gallery" on storage.objects for delete to authenticated using (bucket_id = 'product-gallery' and public.is_bardia_admin());

comment on table public.products is 'Draft catalog; publish only after product specifications and real prices are confirmed.';
comment on column public.orders.total_price_toman is 'NULL while the laboratory has not confirmed a quote; never infer a price from a draft.';
comment on column public.orders.guest_token_hash is 'SHA-256 of a random guest access token; only the server uses it to authorize guest upload and tracking.';
comment on table public.production_events is 'Append-only order status history. Application roles have read-only access.';
comment on table public.order_files is 'Metadata only; original photo binaries live in private Supabase Storage.';
