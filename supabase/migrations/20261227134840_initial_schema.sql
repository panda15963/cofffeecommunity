-- ============================================================================
-- Coffee Community (Web + App) Initial Schema
-- PostgreSQL + PostGIS + Supabase Auth + RLS + Storage
-- ============================================================================

-- 1. Extensions (install into `extensions` schema per Supabase best practice
-- so PostGIS system tables like spatial_ref_sys do not trigger public.rls_auto_enable())
create schema if not exists extensions;
create extension if not exists postgis with schema extensions;
create extension if not exists pgcrypto with schema extensions;

-- 2. Profiles (synced with auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null,
  display_name text not null,
  avatar_url text,
  bio text default '',
  home_country char(2) default 'KR',
  gear_list text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. Global Coffee Origins (Master table for Global Bean Map)
create table if not exists public.coffee_origins (
  id uuid primary key default gen_random_uuid(),
  country_code char(2) not null,
  country_name text not null,
  country_name_ko text not null,
  region_name text not null,
  region_name_ko text not null,
  sub_region text,
  latitude double precision not null,
  longitude double precision not null,
  altitude_range text,
  characteristic_notes text[] not null default '{}',
  is_coffee_belt boolean not null default true,
  created_at timestamptz not null default now(),
  unique (country_code, region_name)
);

create index if not exists idx_coffee_origins_country_code on public.coffee_origins(country_code);

-- 4. Global Cafes & Roasteries (Master table for Global Cafe Map)
create table if not exists public.cafes (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  country_code char(2) not null,
  city text not null,
  address text not null,
  location extensions.geography(Point, 4326) not null,
  latitude double precision not null,
  longitude double precision not null,
  is_roastery boolean not null default false,
  tags text[] not null default '{}',
  description text default '',
  website_url text,
  instagram_handle text,
  cover_photo_url text,
  created_by uuid references public.profiles(id) on delete set null,
  avg_rating numeric(3, 2) not null default 0,
  review_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_cafes_location_gist on public.cafes using gist (location);
create index if not exists idx_cafes_country_city on public.cafes(country_code, city);
create index if not exists idx_cafes_tags_gin on public.cafes using gin (tags);

-- 5. Cafe Reviews
create table if not exists public.cafe_reviews (
  id uuid primary key default gen_random_uuid(),
  cafe_id uuid not null references public.cafes(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  content text not null,
  ordered_menus text[] not null default '{}',
  tags text[] not null default '{}',
  photos text[] not null default '{}',
  visited_at date not null default current_date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_cafe_reviews_cafe_id on public.cafe_reviews(cafe_id, created_at desc);
create index if not exists idx_cafe_reviews_user_id on public.cafe_reviews(user_id, created_at desc);

-- 6. Bean Logs (Personal / Public Tasting Notes — feeds Global Bean Map)
create table if not exists public.bean_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  origin_id uuid not null references public.coffee_origins(id) on delete restrict,
  roastery_cafe_id uuid references public.cafes(id) on delete set null,
  bean_name text not null,
  roaster_name text not null,
  process text not null default 'washed',
  roast_level text not null default 'light_medium',
  variety text,
  flavor_notes text[] not null default '{}',
  acidity smallint not null default 3 check (acidity between 1 and 5),
  sweetness smallint not null default 3 check (sweetness between 1 and 5),
  body smallint not null default 3 check (body between 1 and 5),
  balance smallint not null default 3 check (balance between 1 and 5),
  rating numeric(2, 1) not null default 4.0 check (rating >= 0.5 and rating <= 5.0),
  brew_method text not null default 'pour_over',
  memo text default '',
  photo_url text,
  is_public boolean not null default true,
  tasted_at date not null default current_date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_bean_logs_user_id on public.bean_logs(user_id, tasted_at desc);
create index if not exists idx_bean_logs_origin_id on public.bean_logs(origin_id);
create index if not exists idx_bean_logs_public on public.bean_logs(is_public, created_at desc);
create index if not exists idx_bean_logs_flavor_gin on public.bean_logs using gin (flavor_notes);

-- 7. Home Cafe Posts & Brewing Recipes
create table if not exists public.homecafe_posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  bean_log_id uuid references public.bean_logs(id) on delete set null,
  title text not null,
  content text not null,
  brew_method text not null default 'pour_over',
  recipe jsonb not null default '{}'::jsonb,
  gear_tags text[] not null default '{}',
  photos text[] not null default '{}',
  like_count integer not null default 0,
  comment_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_homecafe_posts_created_at on public.homecafe_posts(created_at desc);
create index if not exists idx_homecafe_posts_brew_method on public.homecafe_posts(brew_method);
create index if not exists idx_homecafe_posts_user_id on public.homecafe_posts(user_id);

-- 8. Community Interactions (Likes, Comments, Bookmarks)
create table if not exists public.post_likes (
  user_id uuid not null references public.profiles(id) on delete cascade,
  post_id uuid not null references public.homecafe_posts(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, post_id)
);

create table if not exists public.post_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.homecafe_posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  content text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_post_comments_post_id on public.post_comments(post_id, created_at asc);

create table if not exists public.bookmarks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  target_type text not null check (target_type in ('cafe', 'bean_log', 'homecafe_post')),
  target_id uuid not null,
  created_at timestamptz not null default now(),
  unique (user_id, target_type, target_id)
);

create index if not exists idx_bookmarks_user_type on public.bookmarks(user_id, target_type);

-- ============================================================================
-- Triggers: updated_at, auto-profile on signup, denormalized counters
-- ============================================================================

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at before update on public.profiles
for each row execute function public.set_updated_at();

drop trigger if exists trg_cafes_updated_at on public.cafes;
create trigger trg_cafes_updated_at before update on public.cafes
for each row execute function public.set_updated_at();

drop trigger if exists trg_cafe_reviews_updated_at on public.cafe_reviews;
create trigger trg_cafe_reviews_updated_at before update on public.cafe_reviews
for each row execute function public.set_updated_at();

drop trigger if exists trg_bean_logs_updated_at on public.bean_logs;
create trigger trg_bean_logs_updated_at before update on public.bean_logs
for each row execute function public.set_updated_at();

drop trigger if exists trg_homecafe_posts_updated_at on public.homecafe_posts;
create trigger trg_homecafe_posts_updated_at before update on public.homecafe_posts
for each row execute function public.set_updated_at();

-- Keep geography(Point) in sync with latitude/longitude on cafes
create or replace function public.sync_cafe_location()
returns trigger
language plpgsql
set search_path = public, extensions
as $$
begin
  new.location = extensions.st_setsrid(extensions.st_makepoint(new.longitude, new.latitude), 4326)::extensions.geography;
  return new;
end;
$$;

drop trigger if exists trg_cafes_sync_location on public.cafes;
create trigger trg_cafes_sync_location before insert or update of latitude, longitude on public.cafes
for each row execute function public.sync_cafe_location();

-- Auto-create profile when a new Supabase Auth user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  base_username text;
begin
  base_username := coalesce(
    nullif(regexp_replace(lower(coalesce(new.raw_user_meta_data->>'preferred_username', split_part(new.email, '@', 1))), '[^a-z0-9_]', '', 'g'), ''),
    'brewer'
  ) || '_' || substr(new.id::text, 1, 6);

  insert into public.profiles (id, username, display_name, avatar_url)
  values (
    new.id,
    base_username,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', split_part(new.email, '@', 1), 'Coffee Lover'),
    new.raw_user_meta_data->>'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- Recalculate cafe avg_rating & review_count
create or replace function public.refresh_cafe_review_stats()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  target_cafe uuid;
begin
  target_cafe := coalesce(new.cafe_id, old.cafe_id);
  update public.cafes
  set
    review_count = (select count(*) from public.cafe_reviews where cafe_id = target_cafe),
    avg_rating = coalesce((select round(avg(rating)::numeric, 2) from public.cafe_reviews where cafe_id = target_cafe), 0)
  where id = target_cafe;
  return null;
end;
$$;

drop trigger if exists trg_cafe_reviews_stats on public.cafe_reviews;
create trigger trg_cafe_reviews_stats
after insert or update or delete on public.cafe_reviews
for each row execute function public.refresh_cafe_review_stats();

-- Recalculate homecafe_posts like_count
create or replace function public.refresh_post_like_count()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  target_post uuid;
begin
  target_post := coalesce(new.post_id, old.post_id);
  update public.homecafe_posts
  set like_count = (select count(*) from public.post_likes where post_id = target_post)
  where id = target_post;
  return null;
end;
$$;

drop trigger if exists trg_post_likes_count on public.post_likes;
create trigger trg_post_likes_count
after insert or delete on public.post_likes
for each row execute function public.refresh_post_like_count();

-- Recalculate homecafe_posts comment_count
create or replace function public.refresh_post_comment_count()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  target_post uuid;
begin
  target_post := coalesce(new.post_id, old.post_id);
  update public.homecafe_posts
  set comment_count = (select count(*) from public.post_comments where post_id = target_post)
  where id = target_post;
  return null;
end;
$$;

drop trigger if exists trg_post_comments_count on public.post_comments;
create trigger trg_post_comments_count
after insert or delete on public.post_comments
for each row execute function public.refresh_post_comment_count();

-- ============================================================================
-- RPC Functions for Separated Global Maps
-- ============================================================================

-- 1) Global Cafe Map: query cafes within current viewport bounding box
create or replace function public.get_cafes_in_bounds(
  min_lng double precision,
  min_lat double precision,
  max_lng double precision,
  max_lat double precision,
  only_roastery boolean default false,
  filter_tag text default null
)
returns table (
  id uuid,
  name text,
  country_code char(2),
  city text,
  address text,
  latitude double precision,
  longitude double precision,
  is_roastery boolean,
  tags text[],
  description text,
  website_url text,
  instagram_handle text,
  cover_photo_url text,
  avg_rating numeric,
  review_count integer
)
language sql
stable
set search_path = public, extensions
as $$
  select
    c.id,
    c.name,
    c.country_code,
    c.city,
    c.address,
    c.latitude,
    c.longitude,
    c.is_roastery,
    c.tags,
    c.description,
    c.website_url,
    c.instagram_handle,
    c.cover_photo_url,
    c.avg_rating,
    c.review_count
  from public.cafes c
  where c.location && extensions.st_makeenvelope(min_lng, min_lat, max_lng, max_lat, 4326)::extensions.geography
    and (not only_roastery or c.is_roastery = true)
    and (filter_tag is null or filter_tag = any(c.tags))
  order by c.avg_rating desc, c.review_count desc
  limit 200;
$$;

-- 2) Global Bean Map: aggregate bean logs by coffee origin (community or personal atlas)
create or replace function public.get_bean_map_stats(
  filter_user_id uuid default null
)
returns table (
  origin_id uuid,
  country_code char(2),
  country_name text,
  country_name_ko text,
  region_name text,
  region_name_ko text,
  latitude double precision,
  longitude double precision,
  altitude_range text,
  log_count bigint,
  avg_rating numeric,
  top_flavors text[]
)
language sql
stable
as $$
  with filtered_logs as (
    select bl.*
    from public.bean_logs bl
    where (
      (filter_user_id is null and bl.is_public = true)
      or (filter_user_id is not null and bl.user_id = filter_user_id)
    )
  ),
  origin_flavors as (
    select
      fl.origin_id,
      array_agg(fn order by cnt desc) as top_flavors
    from (
      select origin_id, unnest(flavor_notes) as fn, count(*) as cnt
      from filtered_logs
      group by origin_id, fn
    ) fl
    group by fl.origin_id
  )
  select
    co.id as origin_id,
    co.country_code,
    co.country_name,
    co.country_name_ko,
    co.region_name,
    co.region_name_ko,
    co.latitude,
    co.longitude,
    co.altitude_range,
    count(fl.id) as log_count,
    coalesce(round(avg(fl.rating)::numeric, 2), 0) as avg_rating,
    coalesce((ofv.top_flavors)[1:4], co.characteristic_notes[1:4]) as top_flavors
  from public.coffee_origins co
  left join filtered_logs fl on fl.origin_id = co.id
  left join origin_flavors ofv on ofv.origin_id = co.id
  group by co.id, ofv.top_flavors
  order by log_count desc, co.country_name asc, co.region_name asc;
$$;

-- ============================================================================
-- Row Level Security (RLS)
-- ============================================================================

alter table public.profiles enable row level security;
alter table public.coffee_origins enable row level security;
alter table public.cafes enable row level security;
alter table public.cafe_reviews enable row level security;
alter table public.bean_logs enable row level security;
alter table public.homecafe_posts enable row level security;
alter table public.post_likes enable row level security;
alter table public.post_comments enable row level security;
alter table public.bookmarks enable row level security;

-- profiles
drop policy if exists "Profiles are viewable by everyone" on public.profiles;
create policy "Profiles are viewable by everyone"
  on public.profiles for select using (true);
drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles for update using (auth.uid() = id);

-- coffee_origins (read-only master data for clients)
drop policy if exists "Coffee origins are viewable by everyone" on public.coffee_origins;
create policy "Coffee origins are viewable by everyone"
  on public.coffee_origins for select using (true);

-- cafes
drop policy if exists "Cafes are viewable by everyone" on public.cafes;
create policy "Cafes are viewable by everyone"
  on public.cafes for select using (true);
drop policy if exists "Authenticated users can add cafes" on public.cafes;
create policy "Authenticated users can add cafes"
  on public.cafes for insert with check (auth.uid() is not null);
drop policy if exists "Cafe creators can update their cafes" on public.cafes;
create policy "Cafe creators can update their cafes"
  on public.cafes for update using (auth.uid() = created_by);

-- cafe_reviews
drop policy if exists "Cafe reviews are viewable by everyone" on public.cafe_reviews;
create policy "Cafe reviews are viewable by everyone"
  on public.cafe_reviews for select using (true);
drop policy if exists "Authenticated users can write cafe reviews" on public.cafe_reviews;
create policy "Authenticated users can write cafe reviews"
  on public.cafe_reviews for insert with check (auth.uid() = user_id);
drop policy if exists "Users can update own cafe reviews" on public.cafe_reviews;
create policy "Users can update own cafe reviews"
  on public.cafe_reviews for update using (auth.uid() = user_id);
drop policy if exists "Users can delete own cafe reviews" on public.cafe_reviews;
create policy "Users can delete own cafe reviews"
  on public.cafe_reviews for delete using (auth.uid() = user_id);

-- bean_logs
drop policy if exists "Public bean logs or own logs are viewable" on public.bean_logs;
create policy "Public bean logs or own logs are viewable"
  on public.bean_logs for select using (is_public = true or auth.uid() = user_id);
drop policy if exists "Users can insert own bean logs" on public.bean_logs;
create policy "Users can insert own bean logs"
  on public.bean_logs for insert with check (auth.uid() = user_id);
drop policy if exists "Users can update own bean logs" on public.bean_logs;
create policy "Users can update own bean logs"
  on public.bean_logs for update using (auth.uid() = user_id);
drop policy if exists "Users can delete own bean logs" on public.bean_logs;
create policy "Users can delete own bean logs"
  on public.bean_logs for delete using (auth.uid() = user_id);

-- homecafe_posts
drop policy if exists "Homecafe posts are viewable by everyone" on public.homecafe_posts;
create policy "Homecafe posts are viewable by everyone"
  on public.homecafe_posts for select using (true);
drop policy if exists "Users can create own homecafe posts" on public.homecafe_posts;
create policy "Users can create own homecafe posts"
  on public.homecafe_posts for insert with check (auth.uid() = user_id);
drop policy if exists "Users can update own homecafe posts" on public.homecafe_posts;
create policy "Users can update own homecafe posts"
  on public.homecafe_posts for update using (auth.uid() = user_id);
drop policy if exists "Users can delete own homecafe posts" on public.homecafe_posts;
create policy "Users can delete own homecafe posts"
  on public.homecafe_posts for delete using (auth.uid() = user_id);

-- post_likes
drop policy if exists "Likes are viewable by everyone" on public.post_likes;
create policy "Likes are viewable by everyone"
  on public.post_likes for select using (true);
drop policy if exists "Users can toggle own likes" on public.post_likes;
create policy "Users can toggle own likes"
  on public.post_likes for insert with check (auth.uid() = user_id);
drop policy if exists "Users can remove own likes" on public.post_likes;
create policy "Users can remove own likes"
  on public.post_likes for delete using (auth.uid() = user_id);

-- post_comments
drop policy if exists "Comments are viewable by everyone" on public.post_comments;
create policy "Comments are viewable by everyone"
  on public.post_comments for select using (true);
drop policy if exists "Users can add own comments" on public.post_comments;
create policy "Users can add own comments"
  on public.post_comments for insert with check (auth.uid() = user_id);
drop policy if exists "Users can delete own comments" on public.post_comments;
create policy "Users can delete own comments"
  on public.post_comments for delete using (auth.uid() = user_id);

-- bookmarks
drop policy if exists "Users can view own bookmarks" on public.bookmarks;
create policy "Users can view own bookmarks"
  on public.bookmarks for select using (auth.uid() = user_id);
drop policy if exists "Users can insert own bookmarks" on public.bookmarks;
create policy "Users can insert own bookmarks"
  on public.bookmarks for insert with check (auth.uid() = user_id);
drop policy if exists "Users can delete own bookmarks" on public.bookmarks;
create policy "Users can delete own bookmarks"
  on public.bookmarks for delete using (auth.uid() = user_id);

-- ============================================================================
-- Storage Buckets (Public Read, Authenticated Own-Folder Write)
-- ============================================================================
insert into storage.buckets (id, name, public)
values
  ('avatars', 'avatars', true),
  ('bean-photos', 'bean-photos', true),
  ('cafe-photos', 'cafe-photos', true),
  ('homecafe-photos', 'homecafe-photos', true)
on conflict (id) do nothing;

drop policy if exists "Public read access for coffee community images" on storage.objects;
create policy "Public read access for coffee community images"
  on storage.objects for select
  using (bucket_id in ('avatars', 'bean-photos', 'cafe-photos', 'homecafe-photos'));

drop policy if exists "Authenticated users can upload into own folder" on storage.objects;
create policy "Authenticated users can upload into own folder"
  on storage.objects for insert
  with check (
    bucket_id in ('avatars', 'bean-photos', 'cafe-photos', 'homecafe-photos')
    and auth.uid() is not null
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users can delete own uploaded images" on storage.objects;
create policy "Users can delete own uploaded images"
  on storage.objects for delete
  using (
    bucket_id in ('avatars', 'bean-photos', 'cafe-photos', 'homecafe-photos')
    and auth.uid()::text = (storage.foldername(name))[1]
  );
