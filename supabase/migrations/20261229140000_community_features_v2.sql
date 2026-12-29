-- BrewAtlas v2 Community Features Migration
-- 1) Bean Degassing & Inventory Tracking on public.bean_logs
-- 2) Cafe Tour Collections & Shareable Links (cafe_collections, cafe_collection_items)
-- 3) Social Follow & Notifications (user_follows, notifications)

-- 1. Bean inventory & degassing columns
alter table public.bean_logs
  add column if not exists roasted_at date,
  add column if not exists inventory_status text not null default 'peak'
    check (inventory_status in ('degassing', 'peak', 'finished')),
  add column if not exists remaining_grams integer
    check (remaining_grams is null or (remaining_grams >= 0 and remaining_grams <= 5000));

create index if not exists idx_bean_logs_inventory
  on public.bean_logs (user_id, inventory_status, tasted_at desc);

-- 2. Cafe Tour Collections
create table if not exists public.cafe_collections (
  id uuid primary key default extensions.gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  description text default '',
  city_tag text default '',
  share_slug text unique not null,
  is_public boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.cafe_collection_items (
  id uuid primary key default extensions.gen_random_uuid(),
  collection_id uuid not null references public.cafe_collections(id) on delete cascade,
  cafe_id uuid not null references public.cafes(id) on delete cascade,
  sort_order integer not null default 0,
  note text default '',
  created_at timestamptz not null default now(),
  unique (collection_id, cafe_id)
);

create index if not exists idx_cafe_collections_user on public.cafe_collections (user_id, created_at desc);
create index if not exists idx_cafe_collections_slug on public.cafe_collections (share_slug);
create index if not exists idx_cafe_collection_items_col on public.cafe_collection_items (collection_id, sort_order);

alter table public.cafe_collections enable row level security;
alter table public.cafe_collection_items enable row level security;

drop policy if exists "Public or own cafe collections are viewable" on public.cafe_collections;
create policy "Public or own cafe collections are viewable"
  on public.cafe_collections for select
  using (is_public = true or auth.uid() = user_id);

drop policy if exists "Users can manage own cafe collections" on public.cafe_collections;
create policy "Users can manage own cafe collections"
  on public.cafe_collections for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Collection items viewable if parent collection is viewable" on public.cafe_collection_items;
create policy "Collection items viewable if parent collection is viewable"
  on public.cafe_collection_items for select
  using (
    exists (
      select 1 from public.cafe_collections c
      where c.id = collection_id
        and (c.is_public = true or c.user_id = auth.uid())
    )
  );

drop policy if exists "Users can manage items in own collections" on public.cafe_collection_items;
create policy "Users can manage items in own collections"
  on public.cafe_collection_items for all
  using (
    exists (
      select 1 from public.cafe_collections c
      where c.id = collection_id and c.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.cafe_collections c
      where c.id = collection_id and c.user_id = auth.uid()
    )
  );

-- 3. Social Follows & Notifications
create table if not exists public.user_follows (
  follower_id uuid not null references public.profiles(id) on delete cascade,
  following_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, following_id),
  check (follower_id <> following_id)
);

create table if not exists public.notifications (
  id uuid primary key default extensions.gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  actor_id uuid references public.profiles(id) on delete set null,
  type text not null check (type in ('like', 'comment', 'follow')),
  post_id uuid references public.homecafe_posts(id) on delete cascade,
  message text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_user_follows_follower on public.user_follows (follower_id);
create index if not exists idx_user_follows_following on public.user_follows (following_id);
create index if not exists idx_notifications_user on public.notifications (user_id, is_read, created_at desc);

alter table public.user_follows enable row level security;
alter table public.notifications enable row level security;

drop policy if exists "Follows are viewable by everyone" on public.user_follows;
create policy "Follows are viewable by everyone"
  on public.user_follows for select
  using (true);

drop policy if exists "Users can manage own follows" on public.user_follows;
create policy "Users can manage own follows"
  on public.user_follows for all
  using (auth.uid() = follower_id)
  with check (auth.uid() = follower_id);

drop policy if exists "Users can read own notifications" on public.notifications;
create policy "Users can read own notifications"
  on public.notifications for select
  using (auth.uid() = user_id);

drop policy if exists "Authenticated users can create notifications" on public.notifications;
create policy "Authenticated users can create notifications"
  on public.notifications for insert
  with check (auth.uid() = actor_id);

drop policy if exists "Users can update own notifications" on public.notifications;
create policy "Users can update own notifications"
  on public.notifications for update
  using (auth.uid() = user_id);

-- 4. Table-level privileges for hardened Supabase roles
grant select on table public.cafe_collections, public.cafe_collection_items, public.user_follows to anon;
grant select, insert, update, delete on table
  public.cafe_collections,
  public.cafe_collection_items,
  public.user_follows,
  public.notifications
  to authenticated, service_role;
