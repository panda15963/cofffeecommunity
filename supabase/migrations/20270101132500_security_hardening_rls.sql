-- Security Hardening Migration
-- 1. Prevent privilege escalation: block non-admins from changing profiles.role
-- 2. Tighten profiles UPDATE policy with explicit WITH CHECK
-- 3. Prevent self-notification spam and oversized notification messages

create or replace function public.prevent_profile_role_escalation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role is distinct from old.role then
    if current_setting('role', true) <> 'service_role'
       and auth.uid() is not null
       and not public.is_admin() then
      raise exception 'Forbidden: only admins can change profile roles'
        using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_prevent_profile_role_escalation on public.profiles;
create trigger trg_prevent_profile_role_escalation
  before update on public.profiles
  for each row
  execute function public.prevent_profile_role_escalation();

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Tighten notifications insert policy: disallow self-notifications & enforce message bounds
drop policy if exists "Authenticated users can create notifications" on public.notifications;
create policy "Authenticated users can create notifications"
  on public.notifications for insert
  with check (
    auth.uid() = actor_id
    and actor_id <> user_id
    and char_length(message) between 1 and 200
  );
