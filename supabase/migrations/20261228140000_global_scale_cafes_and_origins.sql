-- ============================================================================
-- Global Scale Cafes & Origins Support
-- Adds external source deduplication for batch OSM/Overture cafe imports
-- and upgrades viewport RPC limit for WebGL / MarkerClusterer rendering.
-- ============================================================================

alter table public.cafes
  add column if not exists external_source text,
  add column if not exists external_id text;

create unique index if not exists idx_cafes_external_unique
  on public.cafes (external_source, external_id)
  where external_source is not null and external_id is not null;

-- Upgrade PostGIS viewport query to return up to 2,000 cafes per bounds request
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
  limit 2000;
$$;
