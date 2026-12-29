create table public.user_pantry(
owner uuid primary key references auth.users(id) on delete cascade,
contents jsonb not null check(jsonb_typeof(contents)='object' and octet_length(contents::text)<100000)
);
alter table public.user_pantry enable row level security;
revoke all on public.user_pantry from public,anon,authenticated;
grant select on public.user_pantry to authenticated;
grant select,insert,update,delete on public.user_pantry to service_role;
create policy pantry_owner on public.user_pantry for select to authenticated using (auth.uid()=owner);
