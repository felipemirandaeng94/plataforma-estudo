create table public.study_portfolio (
 owner uuid primary key references auth.users on delete cascade default auth.uid(),
 rev bigint not null check(rev>0),
 payload jsonb not null check(jsonb_typeof(payload)='object')
);
alter table public.study_portfolio enable row level security;
revoke all on public.study_portfolio from anon, authenticated;
grant select,insert,update on public.study_portfolio to authenticated;
create policy own_week on public.study_portfolio for all to authenticated
 using ((select auth.uid())=owner) with check ((select auth.uid())=owner);
