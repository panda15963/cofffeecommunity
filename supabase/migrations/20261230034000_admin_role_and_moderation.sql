-- Admin Role & Community Moderation Policies
-- Adds profiles.role ('user' | 'admin') and grants admins moderation rights across community tables.

alter table public.profiles
  add column if not exists role text not null default 'user'
    check (role in ('user', 'admin'));

create index if not exists idx_profiles_role on public.profiles (role);

-- Promote initial owner account if already signed up
update public.profiles p
set role = 'admin'
from auth.users u
where p.id = u.id
  and lower(u.email) = 'seok7521@gmail.com';

-- Helper function to check whether current authenticated user is an admin
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
  );
$$;

grant execute on function public.is_admin() to authenticated, service_role;

-- Admin moderation policies (delete / manage any community content & roles)
drop policy if exists "Admins can update any profile role" on public.profiles;
create policy "Admins can update any profile role"
  on public.profiles for update
  using (public.is_admin());

drop policy if exists "Admins can delete any homecafe post" on public.homecafe_posts;
create policy "Admins can delete any homecafe post"
  on public.homecafe_posts for delete
  using (public.is_admin());

drop policy if exists "Admins can delete any post comment" on public.post_comments;
create policy "Admins can delete any post comment"
  on public.post_comments for delete
  using (public.is_admin());

drop policy if exists "Admins can delete any bean log" on public.bean_logs;
create policy "Admins can delete any bean log"
  on public.bean_logs for delete
  using (public.is_admin());

drop policy if exists "Admins can manage any cafe" on public.cafes;
create policy "Admins can manage any cafe"
  on public.cafes for all
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admins can delete any cafe review" on public.cafe_reviews;
create policy "Admins can delete any cafe review"
  on public.cafe_reviews for delete
  using (public.is_admin());

drop policy if exists "Admins can delete any cafe collection" on public.cafe_collections;
create policy "Admins can delete any cafe collection"
  on public.cafe_collections for delete
  using (public.is_admin());
