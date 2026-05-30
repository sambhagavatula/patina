-- Patina MVP Postgres-compatible schema for Supabase.
-- Run in Supabase SQL editor, then create a private storage bucket named `fit-pics`.

create extension if not exists "pgcrypto";

create table if not exists public.wardrobe_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  brand text,
  category text not null,
  color text,
  purchase_price_cents integer,
  purchase_date date,
  condition text check (condition in ('new', 'secondhand', 'gifted', 'unknown')),
  estimated_resale_value_cents integer,
  notes text,
  image_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table if not exists public.outfits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  outfit_date date not null,
  image_url text not null,
  ai_status text not null check (ai_status in ('pending', 'completed', 'failed', 'skipped')),
  ai_raw_response jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table if not exists public.detected_items (
  id uuid primary key default gen_random_uuid(),
  outfit_id uuid not null references public.outfits(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  category text not null,
  description text,
  color text,
  suggested_label text,
  confidence numeric,
  ai_brand_guess text,
  ai_brand_confidence numeric,
  notes text,
  status text not null check (status in ('pending', 'matched', 'created', 'skipped')),
  wardrobe_item_id uuid references public.wardrobe_items(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.wear_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  wardrobe_item_id uuid not null references public.wardrobe_items(id) on delete cascade,
  outfit_id uuid references public.outfits(id) on delete set null,
  wear_date date not null,
  source text not null check (source in ('outfit_upload', 'manual')),
  created_at timestamptz not null default now(),
  unique (user_id, wardrobe_item_id, wear_date)
);

alter table public.wardrobe_items enable row level security;
alter table public.outfits enable row level security;
alter table public.detected_items enable row level security;
alter table public.wear_events enable row level security;

create policy "Users manage their wardrobe items" on public.wardrobe_items for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users manage their outfits" on public.outfits for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users manage their detected items" on public.detected_items for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users manage their wear events" on public.wear_events for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create index if not exists wardrobe_items_user_id_idx on public.wardrobe_items(user_id) where deleted_at is null;
create index if not exists outfits_user_id_date_idx on public.outfits(user_id, outfit_date desc) where deleted_at is null;
create index if not exists detected_items_outfit_id_idx on public.detected_items(outfit_id);
create index if not exists wear_events_item_date_idx on public.wear_events(wardrobe_item_id, wear_date desc);
