create table public.murals (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 title text not null check (length(title) between 1 and 120),
 layout jsonb not null default '{}',
 created_at timestamptz not null default now()
);
create index murals_owner on public.murals(owner_id);
alter table public.murals enable row level security;
revoke all on public.murals from public, anon, authenticated;
grant select, insert, update, delete on public.murals to authenticated;
create policy own_work on public.murals for all to authenticated
 using ((select auth.uid())=owner_id) with check ((select auth.uid())=owner_id);
create table public.memberships (
 user_id uuid primary key references auth.users(id) on delete cascade,
 tier text not null check(tier in ('sketch','artist','crew'))
);
alter table public.memberships enable row level security;
revoke all on public.memberships from public, anon, authenticated;
grant select on public.memberships to authenticated;
create policy read_own_membership on public.memberships for select to authenticated
 using ((select auth.uid())=user_id);