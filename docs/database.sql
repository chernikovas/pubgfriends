-- PostgreSQL schema for PUBG teammate finder MVP

create table users (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  password_hash text,
  auth_provider text not null default 'discord',
  provider_user_id text,
  created_at timestamptz not null default now()
);

create table player_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references users(id) on delete cascade,
  nickname text not null,
  region text not null check (region in ('EU', 'RU', 'NA', 'ASIA')),
  main_language text not null default 'ru',
  kd numeric(3,2) not null default 0,
  rank_tier text,
  playstyle text,
  has_mic boolean not null default true,
  age_18_plus boolean not null default true,
  discord_tag text,
  steam_url text,
  updated_at timestamptz not null default now()
);

create table lfg_posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references users(id) on delete cascade,
  mode text not null check (mode in ('DUO', 'SQUAD')),
  perspective text not null default 'TPP' check (perspective in ('TPP', 'FPP')),
  min_kd numeric(3,2) not null default 0,
  mic_required boolean not null default true,
  region text not null check (region in ('EU', 'RU', 'NA', 'ASIA')),
  note text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table lfg_applications (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references lfg_posts(id) on delete cascade,
  applicant_id uuid not null references users(id) on delete cascade,
  message text,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'rejected')),
  created_at timestamptz not null default now(),
  unique (post_id, applicant_id)
);

create table reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references users(id) on delete cascade,
  target_user_id uuid not null references users(id) on delete cascade,
  reason text not null,
  created_at timestamptz not null default now()
);

create index idx_profiles_region_kd on player_profiles(region, kd);
create index idx_lfg_active_region_mode on lfg_posts(is_active, region, mode);
