create table if not exists public.prumo_materials (
  owner uuid not null references auth.users(id) on delete cascade,
  resource text not null,
  body jsonb not null,
  primary key(owner,resource)
);
alter table public.prumo_materials enable row level security;
revoke all on public.prumo_materials from public,anon,authenticated;
grant select on public.prumo_materials to authenticated;
drop policy if exists read_personal_material on public.prumo_materials;
create policy read_personal_material on public.prumo_materials for select to authenticated using(owner=(select auth.uid()));
