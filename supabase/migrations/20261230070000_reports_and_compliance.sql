-- Content Reporting System for Community Moderation & App Store UGC Compliance

create table if not exists public.content_reports (
  id uuid primary key default extensions.gen_random_uuid(),
  reporter_id uuid references public.profiles(id) on delete set null,
  target_type text not null check (target_type in ('post', 'comment', 'bean_log', 'cafe_review', 'cafe')),
  target_id uuid not null,
  reason text not null,
  details text default '',
  status text not null default 'open' check (status in ('open', 'resolved', 'dismissed')),
  created_at timestamptz not null default now()
);

create index if not exists idx_content_reports_status
  on public.content_reports (status, created_at desc);

alter table public.content_reports enable row level security;

drop policy if exists "Authenticated users can submit reports" on public.content_reports;
create policy "Authenticated users can submit reports"
  on public.content_reports for insert
  with check (auth.uid() = reporter_id);

drop policy if exists "Admins can view and manage reports" on public.content_reports;
create policy "Admins can view and manage reports"
  on public.content_reports for all
  using (public.is_admin())
  with check (public.is_admin());

grant select, insert, update, delete on table public.content_reports
  to authenticated, service_role;
