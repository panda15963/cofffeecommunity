-- ============================================================================
-- Grant PostgreSQL schema, table, sequence, and RPC privileges to Supabase roles.
-- Row Level Security (RLS) remains enabled on every table to enforce access rules.
-- ============================================================================

grant usage on schema public, extensions to anon, authenticated, service_role;

-- Admin / batch seeder role (`service_role` / `sb_secret_*`)
grant all privileges on all tables in schema public to service_role;
grant all privileges on all sequences in schema public to service_role;
grant all privileges on all routines in schema public to service_role;

alter default privileges in schema public
  grant all privileges on tables to service_role;
alter default privileges in schema public
  grant all privileges on sequences to service_role;

-- Public & signed-in web/app users (still strictly gated by RLS policies)
grant select on all tables in schema public to anon, authenticated;

grant insert, update, delete on
  public.profiles,
  public.cafes,
  public.cafe_reviews,
  public.bean_logs,
  public.homecafe_posts,
  public.post_likes,
  public.post_comments,
  public.bookmarks
to authenticated;

grant execute on function
  public.get_cafes_in_bounds(
    double precision,
    double precision,
    double precision,
    double precision,
    boolean,
    text
  ),
  public.get_bean_map_stats(uuid)
to anon, authenticated, service_role;
