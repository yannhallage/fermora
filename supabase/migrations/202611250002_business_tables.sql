-- Tables métier initiales de FERMORA.
-- Toutes les écritures passent par Express avec la clé serveur privilégiée.

create table if not exists public.media_assets (
  id uuid primary key default gen_random_uuid(),
  storage_bucket text not null,
  storage_path text not null,
  original_name text not null,
  mime_type text not null,
  byte_size bigint not null check (byte_size > 0),
  width integer check (width is null or width > 0),
  height integer check (height is null or height > 0),
  alt_text text not null default '',
  visibility text not null default 'PRIVATE'
    check (visibility in ('PUBLIC', 'PRIVATE')),
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint media_assets_storage_object_unique unique (storage_bucket, storage_path)
);

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique
    check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  description text not null default '',
  display_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.categories (id) on delete restrict,
  name text not null,
  slug text not null unique
    check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  reference text unique,
  short_description text not null default '',
  description text not null default '',
  price_amount bigint check (price_amount is null or price_amount >= 0),
  old_price_amount bigint check (old_price_amount is null or old_price_amount >= 0),
  pricing_type text not null default 'ON_REQUEST'
    check (pricing_type in ('FIXED', 'ON_REQUEST')),
  currency char(3) not null default 'XOF' check (currency = 'XOF'),
  sale_unit text not null default 'unité',
  minimum_quantity numeric(12, 3) not null default 1
    check (minimum_quantity > 0),
  stock_quantity numeric(12, 3)
    check (stock_quantity is null or stock_quantity >= 0),
  low_stock_threshold numeric(12, 3)
    check (low_stock_threshold is null or low_stock_threshold >= 0),
  availability text not null default 'ON_REQUEST'
    check (availability in ('AVAILABLE', 'OUT_OF_STOCK', 'ON_REQUEST', 'COMING_SOON')),
  publication_status text not null default 'DRAFT'
    check (publication_status in ('DRAFT', 'PUBLISHED', 'ARCHIVED')),
  is_featured boolean not null default false,
  display_order integer not null default 0,
  seo_title text,
  seo_description text,
  published_at timestamptz,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint products_pricing_amount_consistent check (
    (pricing_type = 'FIXED' and price_amount is not null)
    or (pricing_type = 'ON_REQUEST' and price_amount is null)
  )
);

create table if not exists public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  media_asset_id uuid not null references public.media_assets (id) on delete restrict,
  alt_text text not null default '',
  display_order integer not null default 0,
  is_primary boolean not null default false,
  created_at timestamptz not null default now(),
  constraint product_images_product_media_unique unique (product_id, media_asset_id)
);

create unique index if not exists product_images_one_primary_per_product_idx
  on public.product_images (product_id)
  where is_primary;

create table if not exists public.product_attributes (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  attribute_key text not null,
  attribute_value text not null,
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint product_attributes_product_key_unique unique (product_id, attribute_key)
);

create table if not exists public.site_settings (
  setting_key text primary key,
  value_text text not null default '',
  description text not null default '',
  updated_by uuid references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now()
);

create table if not exists public.site_pages (
  id uuid primary key default gen_random_uuid(),
  page_key text not null unique
    check (page_key ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null,
  meta_description text not null default '',
  publication_status text not null default 'DRAFT'
    check (publication_status in ('DRAFT', 'PUBLISHED', 'ARCHIVED')),
  is_indexable boolean not null default true,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.site_sections (
  id uuid primary key default gen_random_uuid(),
  page_id uuid not null references public.site_pages (id) on delete cascade,
  section_key text not null,
  eyebrow text not null default '',
  heading text not null default '',
  body text not null default '',
  image_asset_id uuid references public.media_assets (id) on delete set null,
  image_alt_text text not null default '',
  call_to_action_label text not null default '',
  call_to_action_url text not null default '',
  display_order integer not null default 0,
  is_enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint site_sections_page_key_unique unique (page_id, section_key)
);

create table if not exists public.gallery_items (
  id uuid primary key default gen_random_uuid(),
  media_asset_id uuid not null references public.media_assets (id) on delete restrict,
  title text not null default '',
  caption text not null default '',
  alt_text text not null default '',
  display_order integer not null default 0,
  is_published boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.faq_items (
  id uuid primary key default gen_random_uuid(),
  question text not null,
  answer text not null,
  display_order integer not null default 0,
  is_published boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.quote_requests (
  id uuid primary key default gen_random_uuid(),
  customer_name text not null,
  phone text not null,
  email text,
  product_id uuid references public.products (id) on delete set null,
  product_name_snapshot text not null,
  product_reference_snapshot text,
  sale_unit_snapshot text not null,
  price_amount_snapshot bigint
    check (price_amount_snapshot is null or price_amount_snapshot >= 0),
  requested_quantity numeric(12, 3) not null check (requested_quantity > 0),
  customer_type text not null
    check (customer_type in ('INDIVIDUAL', 'PROFESSIONAL', 'RESELLER', 'OTHER')),
  location text not null default '',
  additional_information text not null default '',
  status text not null default 'NEW'
    check (status in ('NEW', 'IN_PROGRESS', 'CLOSED', 'SPAM')),
  consent boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  customer_name text not null,
  phone text not null,
  email text,
  subject text not null,
  message text not null,
  consent boolean not null default false,
  status text not null default 'NEW'
    check (status in ('NEW', 'READ', 'ARCHIVED', 'SPAM')),
  read_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles (id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  metadata jsonb not null default '{}'::jsonb
    check (jsonb_typeof(metadata) = 'object'),
  created_at timestamptz not null default now()
);

create index if not exists products_category_publication_idx
  on public.products (category_id, publication_status, display_order);
create index if not exists products_availability_idx
  on public.products (availability);
create index if not exists products_featured_published_idx
  on public.products (display_order)
  where is_featured and publication_status = 'PUBLISHED';
create index if not exists product_images_product_order_idx
  on public.product_images (product_id, display_order);
create index if not exists product_attributes_product_order_idx
  on public.product_attributes (product_id, display_order);
create index if not exists site_sections_page_order_idx
  on public.site_sections (page_id, display_order);
create index if not exists gallery_items_published_order_idx
  on public.gallery_items (display_order)
  where is_published;
create index if not exists faq_items_published_order_idx
  on public.faq_items (display_order)
  where is_published;
create index if not exists quote_requests_status_created_idx
  on public.quote_requests (status, created_at desc);
create index if not exists contact_messages_status_created_idx
  on public.contact_messages (status, created_at desc);
create index if not exists audit_logs_actor_created_idx
  on public.audit_logs (actor_id, created_at desc);
create index if not exists audit_logs_entity_created_idx
  on public.audit_logs (entity_type, entity_id, created_at desc);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

revoke all on function public.set_updated_at() from public, anon, authenticated;
grant execute on function public.set_updated_at() to service_role;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists media_assets_set_updated_at on public.media_assets;
create trigger media_assets_set_updated_at
  before update on public.media_assets
  for each row execute function public.set_updated_at();

drop trigger if exists categories_set_updated_at on public.categories;
create trigger categories_set_updated_at
  before update on public.categories
  for each row execute function public.set_updated_at();

drop trigger if exists products_set_updated_at on public.products;
create trigger products_set_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

drop trigger if exists product_attributes_set_updated_at on public.product_attributes;
create trigger product_attributes_set_updated_at
  before update on public.product_attributes
  for each row execute function public.set_updated_at();

drop trigger if exists site_settings_set_updated_at on public.site_settings;
create trigger site_settings_set_updated_at
  before update on public.site_settings
  for each row execute function public.set_updated_at();

drop trigger if exists site_pages_set_updated_at on public.site_pages;
create trigger site_pages_set_updated_at
  before update on public.site_pages
  for each row execute function public.set_updated_at();

drop trigger if exists site_sections_set_updated_at on public.site_sections;
create trigger site_sections_set_updated_at
  before update on public.site_sections
  for each row execute function public.set_updated_at();

drop trigger if exists gallery_items_set_updated_at on public.gallery_items;
create trigger gallery_items_set_updated_at
  before update on public.gallery_items
  for each row execute function public.set_updated_at();

drop trigger if exists faq_items_set_updated_at on public.faq_items;
create trigger faq_items_set_updated_at
  before update on public.faq_items
  for each row execute function public.set_updated_at();

drop trigger if exists quote_requests_set_updated_at on public.quote_requests;
create trigger quote_requests_set_updated_at
  before update on public.quote_requests
  for each row execute function public.set_updated_at();

drop trigger if exists contact_messages_set_updated_at on public.contact_messages;
create trigger contact_messages_set_updated_at
  before update on public.contact_messages
  for each row execute function public.set_updated_at();

alter table public.media_assets enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;
alter table public.product_attributes enable row level security;
alter table public.site_settings enable row level security;
alter table public.site_pages enable row level security;
alter table public.site_sections enable row level security;
alter table public.gallery_items enable row level security;
alter table public.faq_items enable row level security;
alter table public.quote_requests enable row level security;
alter table public.contact_messages enable row level security;
alter table public.audit_logs enable row level security;

revoke all on table public.media_assets from public, anon, authenticated;
revoke all on table public.categories from public, anon, authenticated;
revoke all on table public.products from public, anon, authenticated;
revoke all on table public.product_images from public, anon, authenticated;
revoke all on table public.product_attributes from public, anon, authenticated;
revoke all on table public.site_settings from public, anon, authenticated;
revoke all on table public.site_pages from public, anon, authenticated;
revoke all on table public.site_sections from public, anon, authenticated;
revoke all on table public.gallery_items from public, anon, authenticated;
revoke all on table public.faq_items from public, anon, authenticated;
revoke all on table public.quote_requests from public, anon, authenticated;
revoke all on table public.contact_messages from public, anon, authenticated;
revoke all on table public.audit_logs from public, anon, authenticated;

grant select, insert, update, delete on table public.media_assets to service_role;
grant select, insert, update, delete on table public.categories to service_role;
grant select, insert, update, delete on table public.products to service_role;
grant select, insert, update, delete on table public.product_images to service_role;
grant select, insert, update, delete on table public.product_attributes to service_role;
grant select, insert, update, delete on table public.site_settings to service_role;
grant select, insert, update, delete on table public.site_pages to service_role;
grant select, insert, update, delete on table public.site_sections to service_role;
grant select, insert, update, delete on table public.gallery_items to service_role;
grant select, insert, update, delete on table public.faq_items to service_role;
grant select, insert, update, delete on table public.quote_requests to service_role;
grant select, insert, update, delete on table public.contact_messages to service_role;
grant select, insert, update, delete on table public.audit_logs to service_role;
