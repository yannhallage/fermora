create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  role text not null check (role in ('OWNER', 'ADMIN', 'EDITOR')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists profiles_role_active_idx
  on public.profiles (role, is_active);

create table if not exists public.admin_sessions (
  session_hash text primary key check (session_hash ~ '^[a-f0-9]{64}$'),
  user_id uuid not null references public.profiles (id) on delete cascade,
  encrypted_payload text not null,
  iv text not null,
  auth_tag text not null,
  flow text not null check (flow in ('admin', 'recovery')),
  access_expires_at timestamptz not null,
  session_expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint admin_sessions_expiration_order check (session_expires_at > created_at)
);

create index if not exists admin_sessions_user_id_idx
  on public.admin_sessions (user_id);

create index if not exists admin_sessions_expiration_idx
  on public.admin_sessions (session_expires_at);

alter table public.profiles enable row level security;
alter table public.admin_sessions enable row level security;

revoke all on table public.profiles from public, anon, authenticated;
revoke all on table public.admin_sessions from public, anon, authenticated;
grant select, insert, update, delete on table public.profiles to service_role;
grant select, insert, update, delete on table public.admin_sessions to service_role;
