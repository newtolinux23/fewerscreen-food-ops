-- =====================================================================
-- FewerScreen Food Ops — multi-tenant schema
-- Phase 1: storefront writes orders via public.create_order() (service role).
-- Phase 2: /ops, /tv, /route read/write as authenticated tenant members (RLS).
--
-- Every business table carries tenant_id (text slug, = tenants/<id>.json "id").
-- The three order paths share one `orders` table keyed by order_type
-- ('weekly_prep' | 'special_order' | 'catering') so /ops and /tv get one feed.
--
-- Idempotent: safe to re-run in the Supabase SQL editor.
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------
do $$ begin
  create type public.order_type as enum ('weekly_prep', 'special_order', 'catering');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.order_status as enum (
    'new', 'pending_payment', 'paid', 'confirmed', 'in_prep', 'ready',
    'out_for_delivery', 'delivered', 'cancelled', 'refunded'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.mofongo_protein as enum ('beef', 'chicken', 'seafood');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.member_role as enum ('owner', 'manager', 'kitchen', 'driver', 'viewer');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.lead_status as enum (
    'new', 'contacted', 'qualified', 'proposal', 'won', 'lost', 'do_not_contact'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.route_status as enum ('planned', 'in_progress', 'completed', 'cancelled');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.stop_status as enum ('pending', 'en_route', 'delivered', 'failed', 'skipped');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.inventory_status as enum ('needed', 'ordered', 'in_stock', 'low', 'out');
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

create or replace function public.try_timestamptz(p text)
returns timestamptz language plpgsql immutable set search_path = '' as $$
begin
  return p::timestamptz;
exception when others then
  return null;
end $$;

-- ---------------------------------------------------------------------
-- Tenants & membership
-- ---------------------------------------------------------------------
create table if not exists public.tenants (
  id                 text primary key check (id ~ '^[a-z0-9-]{2,40}$'),
  name               text not null,
  storefront_domains text[] not null default '{}',
  ops_domain         text,
  timezone           text not null default 'America/Chicago',
  -- cutoff_isodow (1=Mon..7=Sun), cutoff_time 'HH:MM', delivery_windows[], etc.
  settings           jsonb not null default '{}'::jsonb,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);

create table if not exists public.tenant_members (
  tenant_id  text not null references public.tenants(id) on delete cascade,
  user_id    uuid not null references auth.users(id) on delete cascade,
  role       public.member_role not null default 'viewer',
  created_at timestamptz not null default now(),
  primary key (tenant_id, user_id)
);
create index if not exists tenant_members_user_idx on public.tenant_members (user_id);

create or replace function public.is_tenant_member(
  p_tenant text,
  p_roles public.member_role[] default null
) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.tenant_members m
    where m.tenant_id = p_tenant
      and m.user_id = (select auth.uid())
      and (p_roles is null or m.role = any (p_roles))
  );
$$;

-- ---------------------------------------------------------------------
-- Menu (lets /ops rotate the weekly 5 without a deploy)
-- ---------------------------------------------------------------------
create table if not exists public.menu_items (
  id          uuid primary key default gen_random_uuid(),
  tenant_id   text not null references public.tenants(id) on delete cascade,
  slug        text not null,
  name_en     text not null,
  name_es     text not null,
  active      boolean not null default true,
  sort        smallint not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (tenant_id, slug)
);

-- ---------------------------------------------------------------------
-- Customers
-- ---------------------------------------------------------------------
create table if not exists public.customers (
  id              uuid primary key default gen_random_uuid(),
  tenant_id       text not null references public.tenants(id) on delete cascade,
  name            text not null,
  phone           text not null,
  phone_digits    text generated always as (right(regexp_replace(phone, '\D', '', 'g'), 10)) stored,
  email           text,
  default_address text,
  notes           text,
  first_src       text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  unique (tenant_id, phone_digits)
);

-- ---------------------------------------------------------------------
-- Orders: weekly_prep | special_order | catering
-- ---------------------------------------------------------------------
create table if not exists public.orders (
  id                      uuid primary key default gen_random_uuid(),
  tenant_id               text not null references public.tenants(id) on delete cascade,
  order_ref               uuid not null unique,
  customer_id             uuid references public.customers(id) on delete set null,
  order_type              public.order_type not null,
  status                  public.order_status not null default 'new',
  locale                  text not null default 'en' check (locale in ('en', 'es')),

  -- delivery
  week_of                 date,            -- Monday delivery date (weekly_prep)
  delivery_window         text,            -- e.g. '9:00 AM – 1:00 PM'
  delivery_address        text not null,
  preferred_date          text,            -- free text for special/catering

  -- weekly_prep
  tier_size               smallint constraint orders_tier_size_check check (tier_size between 1 and 100), -- number of plates
  mofongo_protein         public.mofongo_protein,

  -- all paths
  mods_allergies          text,
  details                 text,            -- special_order request

  -- catering
  headcount               integer check (headcount is null or headcount > 0),
  event_date              text,
  event_type              text,

  -- money (cents). Server-computed; never from the client.
  subtotal_cents          integer check (subtotal_cents is null or subtotal_cents >= 0),
  delivery_fee_cents      integer check (delivery_fee_cents is null or delivery_fee_cents >= 0),
  square_payment_link_id  text,
  square_payment_link_url text,
  square_order_id         text,
  paid_at                 timestamptz,

  -- attribution (?src= + UTM, last touch)
  src                     text check (src is null or src in ('fb', 'ig', 'tt', 'wa', 'repeat')),
  utm_source              text,
  utm_medium              text,
  utm_campaign            text,
  utm_content             text,
  utm_term                text,
  click_id                text,
  referrer                text,
  landing_path            text,
  attribution_captured_at timestamptz,

  raw                     jsonb not null default '{}'::jsonb,
  created_at              timestamptz not null default now(),
  updated_at              timestamptz not null default now(),

  constraint weekly_prep_has_box check (order_type <> 'weekly_prep' or tier_size is not null)
);

-- Databases created before any-count carts only allowed 5, 10 or 15 plates.
alter table public.orders drop constraint if exists orders_tier_size_check;
alter table public.orders add constraint orders_tier_size_check check (tier_size between 1 and 100);
create index if not exists orders_tenant_week_idx    on public.orders (tenant_id, week_of, status);
create index if not exists orders_tenant_created_idx on public.orders (tenant_id, created_at desc);
create index if not exists orders_tenant_type_idx    on public.orders (tenant_id, order_type, status);
create index if not exists orders_tenant_src_idx     on public.orders (tenant_id, src, utm_campaign);
create index if not exists orders_customer_idx       on public.orders (customer_id);

create table if not exists public.order_items (
  id             uuid primary key default gen_random_uuid(),
  tenant_id      text not null references public.tenants(id) on delete cascade,
  order_id       uuid not null references public.orders(id) on delete cascade,
  plate_id       text not null,
  plate_name     text not null,
  qty            integer not null check (qty > 0),
  protein_choice public.mofongo_protein,
  created_at     timestamptz not null default now()
);
create index if not exists order_items_order_idx on public.order_items (order_id);
create index if not exists order_items_tenant_plate_idx on public.order_items (tenant_id, plate_id);

-- ---------------------------------------------------------------------
-- Inventory notes (/ops shopping & prep list)
-- ---------------------------------------------------------------------
create table if not exists public.inventory_notes (
  id         uuid primary key default gen_random_uuid(),
  tenant_id  text not null references public.tenants(id) on delete cascade,
  week_of    date,
  item       text not null,
  quantity   numeric(10, 2),
  unit       text,
  status     public.inventory_status not null default 'needed',
  note       text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists inventory_notes_tenant_week_idx on public.inventory_notes (tenant_id, week_of, status);

-- ---------------------------------------------------------------------
-- Catering leads (treg.to CSV imports + manual)
--   1. \copy public.catering_leads_staging(...) from 'leads.csv' csv header
--      (or Supabase table editor "Import CSV" into catering_leads_staging)
--   2. select public.promote_catering_leads('cooper', 'treg');
-- ---------------------------------------------------------------------
create table if not exists public.catering_leads (
  id                 uuid primary key default gen_random_uuid(),
  tenant_id          text not null references public.tenants(id) on delete cascade,
  source             text not null default 'treg',
  source_ref         text,
  business_name      text,
  contact_name       text,
  contact_title      text,
  email              text,
  phone              text,
  website            text,
  address            text,
  city               text,
  state              text,
  zip                text,
  category           text,
  employee_count     integer,
  rating             numeric(3, 2),
  review_count       integer,
  lat                double precision,
  lng                double precision,
  status             public.lead_status not null default 'new',
  notes              text,
  last_contacted_at  timestamptz,
  converted_order_id uuid references public.orders(id) on delete set null,
  raw                jsonb not null default '{}'::jsonb,
  dedupe_key         text generated always as (
    coalesce(
      nullif(source_ref, ''),
      nullif(lower(email), ''),
      nullif(right(regexp_replace(coalesce(phone, ''), '\D', '', 'g'), 10), ''),
      lower(coalesce(business_name, '') || '|' || coalesce(zip, ''))
    )
  ) stored,
  imported_at        timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  unique (tenant_id, source, dedupe_key)
);
create index if not exists catering_leads_tenant_status_idx on public.catering_leads (tenant_id, status);
create index if not exists catering_leads_tenant_city_idx   on public.catering_leads (tenant_id, city, category);

-- Loose, all-text landing table matching common treg.to export columns.
create table if not exists public.catering_leads_staging (
  business_name  text,
  contact_name   text,
  contact_title  text,
  email          text,
  phone          text,
  website        text,
  address        text,
  city           text,
  state          text,
  zip            text,
  category       text,
  employee_count text,
  rating         text,
  review_count   text,
  lat            text,
  lng            text,
  source_ref     text,
  extra          jsonb,
  loaded_at      timestamptz not null default now()
);

create or replace function public.promote_catering_leads(p_tenant text, p_source text default 'treg')
returns integer
language plpgsql set search_path = '' as $$
declare
  v_count integer;
begin
  with ins as (
    insert into public.catering_leads (
      tenant_id, source, source_ref, business_name, contact_name, contact_title,
      email, phone, website, address, city, state, zip, category,
      employee_count, rating, review_count, lat, lng, raw
    )
    select
      p_tenant, p_source, nullif(trim(s.source_ref), ''), nullif(trim(s.business_name), ''),
      nullif(trim(s.contact_name), ''), nullif(trim(s.contact_title), ''),
      nullif(lower(trim(s.email)), ''), nullif(trim(s.phone), ''), nullif(trim(s.website), ''),
      nullif(trim(s.address), ''), nullif(trim(s.city), ''), nullif(trim(s.state), ''),
      nullif(trim(s.zip), ''), nullif(trim(s.category), ''),
      case when s.employee_count ~ '^\d+$' then s.employee_count::integer end,
      case when s.rating ~ '^\d+(\.\d+)?$' then s.rating::numeric end,
      case when s.review_count ~ '^\d+$' then s.review_count::integer end,
      case when s.lat ~ '^-?\d+(\.\d+)?$' then s.lat::double precision end,
      case when s.lng ~ '^-?\d+(\.\d+)?$' then s.lng::double precision end,
      coalesce(s.extra, '{}'::jsonb)
    from (
      -- one row per lead per batch (same key as catering_leads.dedupe_key), newest wins
      select distinct on (
        coalesce(
          nullif(trim(st.source_ref), ''),
          nullif(lower(trim(st.email)), ''),
          nullif(right(regexp_replace(coalesce(st.phone, ''), '\D', '', 'g'), 10), ''),
          lower(coalesce(nullif(trim(st.business_name), ''), '') || '|' || coalesce(nullif(trim(st.zip), ''), ''))
        )
      ) st.*
      from public.catering_leads_staging st
      order by
        coalesce(
          nullif(trim(st.source_ref), ''),
          nullif(lower(trim(st.email)), ''),
          nullif(right(regexp_replace(coalesce(st.phone, ''), '\D', '', 'g'), 10), ''),
          lower(coalesce(nullif(trim(st.business_name), ''), '') || '|' || coalesce(nullif(trim(st.zip), ''), ''))
        ),
        st.loaded_at desc
    ) s
    on conflict (tenant_id, source, dedupe_key) do update set
      business_name  = coalesce(excluded.business_name, catering_leads.business_name),
      contact_name   = coalesce(excluded.contact_name, catering_leads.contact_name),
      contact_title  = coalesce(excluded.contact_title, catering_leads.contact_title),
      email          = coalesce(excluded.email, catering_leads.email),
      phone          = coalesce(excluded.phone, catering_leads.phone),
      website        = coalesce(excluded.website, catering_leads.website),
      rating         = coalesce(excluded.rating, catering_leads.rating),
      review_count   = coalesce(excluded.review_count, catering_leads.review_count),
      updated_at     = now()
    returning 1
  )
  select count(*) into v_count from ins;

  delete from public.catering_leads_staging;
  return v_count;
end $$;

-- ---------------------------------------------------------------------
-- Delivery routes (/route driver view)
-- ---------------------------------------------------------------------
create table if not exists public.delivery_routes (
  id              uuid primary key default gen_random_uuid(),
  tenant_id       text not null references public.tenants(id) on delete cascade,
  route_date      date not null,
  delivery_window text,
  name            text,
  driver_user_id  uuid references auth.users(id) on delete set null,
  driver_name     text,
  status          public.route_status not null default 'planned',
  start_address   text,
  notes           text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index if not exists delivery_routes_tenant_date_idx on public.delivery_routes (tenant_id, route_date);
create index if not exists delivery_routes_driver_idx on public.delivery_routes (driver_user_id, route_date);

create table if not exists public.delivery_stops (
  id              uuid primary key default gen_random_uuid(),
  tenant_id       text not null references public.tenants(id) on delete cascade,
  route_id        uuid not null references public.delivery_routes(id) on delete cascade,
  order_id        uuid not null references public.orders(id) on delete cascade,
  seq             integer not null check (seq > 0),
  eta             timestamptz,
  status          public.stop_status not null default 'pending',
  delivered_at    timestamptz,
  proof_photo_url text,
  notes           text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  unique (route_id, order_id),
  constraint delivery_stops_seq_unique unique (route_id, seq) deferrable initially deferred
);
create index if not exists delivery_stops_order_idx on public.delivery_stops (order_id);

-- ---------------------------------------------------------------------
-- updated_at triggers
-- ---------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array[
    'tenants', 'menu_items', 'customers', 'orders', 'inventory_notes',
    'catering_leads', 'delivery_routes', 'delivery_stops'
  ] loop
    execute format('drop trigger if exists set_updated_at on public.%I', t);
    execute format(
      'create trigger set_updated_at before update on public.%I
         for each row execute function public.set_updated_at()', t);
  end loop;
end $$;

-- ---------------------------------------------------------------------
-- Delivery-date logic: next Monday whose cutoff (default Fri 20:00 local)
-- hasn't passed yet.
-- ---------------------------------------------------------------------
create or replace function public.next_delivery_date(p_tenant text, p_at timestamptz default now())
returns date
language plpgsql stable set search_path = '' as $$
declare
  v_tz          text;
  v_cutoff_dow  integer;
  v_cutoff_time time;
  v_local       timestamp;
  v_monday      date;
begin
  select t.timezone,
         coalesce((t.settings ->> 'cutoff_isodow')::integer, 5),
         coalesce((t.settings ->> 'cutoff_time')::time, '20:00'::time)
    into v_tz, v_cutoff_dow, v_cutoff_time
    from public.tenants t where t.id = p_tenant;

  v_local  := p_at at time zone coalesce(v_tz, 'America/Chicago');
  v_monday := v_local::date + (8 - extract(isodow from v_local)::integer);

  -- Cutoff = configured weekday/time in the week before that Monday.
  if v_local > ((v_monday - 7 + (v_cutoff_dow - 1)) + v_cutoff_time) then
    v_monday := v_monday + 7;
  end if;
  return v_monday;
end $$;

-- ---------------------------------------------------------------------
-- create_order(p_order jsonb) -> order id
-- Called by the storefront API with the service-role key. Payload is the
-- server-validated PricedOrder (src/lib/orders.ts) + orderRef/status/square.
-- Idempotent on orderRef.
-- ---------------------------------------------------------------------
create or replace function public.create_order(p_order jsonb)
returns uuid
language plpgsql set search_path = '' as $$
declare
  v_tenant   text := p_order ->> 'tenantId';
  v_type     public.order_type := (p_order ->> 'type')::public.order_type;
  v_ref      uuid := (p_order ->> 'orderRef')::uuid;
  v_attr     jsonb := coalesce(p_order -> 'attribution', '{}'::jsonb);
  v_mofongo  public.mofongo_protein := nullif(p_order ->> 'mofongoProtein', '')::public.mofongo_protein;
  v_customer uuid;
  v_order    uuid;
  v_item     jsonb;
begin
  if not exists (select 1 from public.tenants where id = v_tenant) then
    raise exception 'unknown tenant %', v_tenant;
  end if;

  select id into v_order from public.orders where order_ref = v_ref;
  if v_order is not null then
    return v_order;
  end if;

  insert into public.customers (tenant_id, name, phone, email, default_address, first_src)
  values (
    v_tenant,
    p_order #>> '{customer,name}',
    p_order #>> '{customer,phone}',
    nullif(p_order #>> '{customer,email}', ''),
    p_order #>> '{delivery,address}',
    nullif(v_attr ->> 'src', '')
  )
  on conflict (tenant_id, phone_digits) do update set
    name            = excluded.name,
    email           = coalesce(excluded.email, public.customers.email),
    default_address = excluded.default_address,
    updated_at      = now()
  returning id into v_customer;

  insert into public.orders (
    tenant_id, order_ref, customer_id, order_type, status, locale,
    week_of, delivery_window, delivery_address, preferred_date,
    tier_size, mofongo_protein, mods_allergies, details,
    headcount, event_date, event_type,
    subtotal_cents, delivery_fee_cents,
    square_payment_link_id, square_payment_link_url, square_order_id,
    src, utm_source, utm_medium, utm_campaign, utm_content, utm_term,
    click_id, referrer, landing_path, attribution_captured_at, raw
  ) values (
    v_tenant, v_ref, v_customer, v_type,
    coalesce(nullif(p_order ->> 'status', ''), 'new')::public.order_status,
    coalesce(nullif(p_order ->> 'locale', ''), 'en'),
    case when v_type = 'weekly_prep' then public.next_delivery_date(v_tenant) end,
    nullif(p_order #>> '{delivery,window}', ''),
    p_order #>> '{delivery,address}',
    nullif(p_order #>> '{delivery,preferredDate}', ''),
    nullif(p_order #>> '{box,tierSize}', '')::smallint,
    v_mofongo,
    nullif(p_order ->> 'modsAllergies', ''),
    nullif(p_order ->> 'details', ''),
    nullif(p_order #>> '{catering,headcount}', '')::integer,
    nullif(p_order #>> '{catering,eventDate}', ''),
    nullif(p_order #>> '{catering,eventType}', ''),
    nullif(p_order ->> 'subtotalCents', '')::integer,
    nullif(p_order ->> 'deliveryFeeCents', '')::integer,
    nullif(p_order #>> '{square,paymentLinkId}', ''),
    nullif(p_order #>> '{square,paymentLinkUrl}', ''),
    nullif(p_order #>> '{square,orderId}', ''),
    nullif(v_attr ->> 'src', ''),
    nullif(v_attr ->> 'utm_source', ''),
    nullif(v_attr ->> 'utm_medium', ''),
    nullif(v_attr ->> 'utm_campaign', ''),
    nullif(v_attr ->> 'utm_content', ''),
    nullif(v_attr ->> 'utm_term', ''),
    nullif(v_attr ->> 'click_id', ''),
    nullif(v_attr ->> 'referrer', ''),
    nullif(v_attr ->> 'landing_path', ''),
    public.try_timestamptz(v_attr ->> 'captured_at'),
    p_order
  )
  returning id into v_order;

  if v_type = 'weekly_prep' then
    for v_item in select * from jsonb_array_elements(coalesce(p_order #> '{box,items}', '[]'::jsonb)) loop
      insert into public.order_items (tenant_id, order_id, plate_id, plate_name, qty, protein_choice)
      values (
        v_tenant,
        v_order,
        v_item ->> 'plateId',
        coalesce(
          (select m.name_en from public.menu_items m
            where m.tenant_id = v_tenant and m.slug = v_item ->> 'plateId'),
          v_item ->> 'plateId'
        ),
        (v_item ->> 'qty')::integer,
        case when v_item ->> 'plateId' = 'volcan-mofongo' then v_mofongo end
      );
    end loop;
  end if;

  return v_order;
end $$;

-- Only the server (service role) may call write RPCs.
revoke all on function public.create_order(jsonb) from public, anon, authenticated;
grant execute on function public.create_order(jsonb) to service_role;
revoke all on function public.promote_catering_leads(text, text) from public, anon, authenticated;
grant execute on function public.promote_catering_leads(text, text) to service_role;

-- ---------------------------------------------------------------------
-- /tv: production counts per Monday (respects caller's RLS)
-- ---------------------------------------------------------------------
create or replace view public.kitchen_production
with (security_invoker = true) as
select
  o.tenant_id,
  o.week_of,
  i.plate_id,
  i.plate_name,
  i.protein_choice,
  sum(i.qty)::integer as total_qty,
  count(distinct o.id)::integer as order_count
from public.orders o
join public.order_items i on i.order_id = o.id
where o.order_type = 'weekly_prep'
  and o.status in ('new', 'paid', 'confirmed', 'in_prep', 'ready')
group by o.tenant_id, o.week_of, i.plate_id, i.plate_name, i.protein_choice;

-- ---------------------------------------------------------------------
-- Row Level Security
-- anon: no table access (storefront writes go through the service role).
-- authenticated: tenant members only. Phase 2 can narrow by role.
-- ---------------------------------------------------------------------
alter table public.tenants                enable row level security;
alter table public.tenant_members         enable row level security;
alter table public.menu_items             enable row level security;
alter table public.customers              enable row level security;
alter table public.orders                 enable row level security;
alter table public.order_items            enable row level security;
alter table public.inventory_notes        enable row level security;
alter table public.catering_leads         enable row level security;
alter table public.catering_leads_staging enable row level security;
alter table public.delivery_routes        enable row level security;
alter table public.delivery_stops         enable row level security;

drop policy if exists tenants_member_read on public.tenants;
create policy tenants_member_read on public.tenants
  for select to authenticated using (public.is_tenant_member(id));

drop policy if exists tenants_owner_write on public.tenants;
create policy tenants_owner_write on public.tenants
  for update to authenticated
  using (public.is_tenant_member(id, array['owner']::public.member_role[]))
  with check (public.is_tenant_member(id, array['owner']::public.member_role[]));

drop policy if exists members_self_read on public.tenant_members;
create policy members_self_read on public.tenant_members
  for select to authenticated
  using (user_id = (select auth.uid()) or public.is_tenant_member(tenant_id, array['owner', 'manager']::public.member_role[]));

drop policy if exists members_owner_manage on public.tenant_members;
create policy members_owner_manage on public.tenant_members
  for all to authenticated
  using (public.is_tenant_member(tenant_id, array['owner']::public.member_role[]))
  with check (public.is_tenant_member(tenant_id, array['owner']::public.member_role[]));

do $$
declare t text;
begin
  foreach t in array array[
    'menu_items', 'customers', 'orders', 'order_items', 'inventory_notes',
    'catering_leads', 'delivery_routes', 'delivery_stops'
  ] loop
    execute format('drop policy if exists tenant_member_all on public.%I', t);
    execute format(
      'create policy tenant_member_all on public.%I for all to authenticated
         using (public.is_tenant_member(tenant_id))
         with check (public.is_tenant_member(tenant_id))', t);
  end loop;
end $$;
-- catering_leads_staging: no policies => service role / SQL editor only.

-- ---------------------------------------------------------------------
-- Realtime for /tv and /ops live boards
-- ---------------------------------------------------------------------
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    begin
      alter publication supabase_realtime add table public.orders, public.order_items, public.delivery_stops;
    exception when duplicate_object then null;
    end;
  end if;
end $$;

-- ---------------------------------------------------------------------
-- Seed: Tenant #1
-- ---------------------------------------------------------------------
insert into public.tenants (id, name, storefront_domains, ops_domain, timezone, settings)
values (
  'cooper',
  'The Chef By The Cooper',
  array['thechefbythecooper.com', 'www.thechefbythecooper.com'],
  'eats.fewerscreen.com',
  'America/Chicago',
  jsonb_build_object(
    'cutoff_isodow', 5,
    'cutoff_time', '20:00',
    'delivery_windows', jsonb_build_array('Monday 8:00 AM – 11:00 AM', 'Monday 11:00 AM – 2:00 PM', 'Tuesday · East DFW route', 'Pickup')
  )
)
on conflict (id) do nothing;

-- Volcan Mofongo is special order only, so it is not an active weekly item.
insert into public.menu_items (tenant_id, slug, name_en, name_es, sort, active) values
  ('cooper', 'pechuga-rellena',   'Pechuga Rellena',       'Pechuga Rellena',       1, true),
  ('cooper', 'carne-frita',       'Carne Frita',           'Carne Frita',           2, true),
  ('cooper', 'volcan-mofongo',    'Volcan Mofongo',        'Volcán Mofongo',        3, false),
  ('cooper', 'chicken-alfredo',   'Chicken Alfredo Pasta', 'Pasta Chicken Alfredo', 4, true),
  ('cooper', 'spanish-spaghetti', 'Spanish Spaghetti',     'Espagueti Criollo',     5, true)
on conflict (tenant_id, slug) do nothing;
