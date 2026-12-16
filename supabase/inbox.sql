create table if not exists public.plan_inbox(
 id uuid primary key default gen_random_uuid(),
 owner uuid not null references auth.users on delete cascade,
 created_at timestamptz not null default now(),
 plan jsonb not null check(jsonb_typeof(plan)='object' and octet_length(plan::text)<120000)
);
create index if not exists inbox_owner on public.plan_inbox(owner,created_at desc);
alter table public.plan_inbox enable row level security;
revoke all on public.plan_inbox from public,anon,authenticated;
grant select on public.plan_inbox to authenticated;
do $$ begin
 if not exists(select 1 from pg_policies where schemaname='public' and tablename='plan_inbox' and policyname='read_own_drafts') then
 create policy read_own_drafts on public.plan_inbox for select to authenticated using(owner=(select auth.uid()));
 end if;
end $$;
create or replace view public.study_summary with (security_invoker=true) as
select p.owner, p.rev, (t.ordinality-1)::integer as activity_id,
 (t.item->>'week')::int+1 as goal_number,
 t.item->>'title' as topic, t.item->>'type' as activity_type,
 (t.item->>'s')::int as subject_index, (t.item->>'min')::int as planned_minutes,
 coalesce(sum((s.item->>'sec')::bigint),0) as seconds,
 coalesce(sum((s.item->>'q')::int),0) as questions,
 coalesce(sum((s.item->>'h')::int),0) as hits,
 coalesce((array_agg((s.item->>'done')::boolean order by s.ordinality))[1],false) as completed
from public.study_portfolio p
cross join lateral jsonb_array_elements(p.payload->'tasks') with ordinality t(item,ordinality)
left join lateral jsonb_array_elements(p.payload->'sessions') with ordinality s(item,ordinality)
 on (s.item->>'i')::integer=t.ordinality-1
where not coalesce((t.item->>'extra')::boolean,false)
group by p.owner,p.rev,t.ordinality,t.item;
revoke all on public.study_summary from public,anon,authenticated;
grant select on public.study_summary to authenticated;
