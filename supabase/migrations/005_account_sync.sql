-- Keep existing pantry rows and their owner-only policies.
alter table public.user_pantry
  add column profile jsonb not null default '{}' check(jsonb_typeof(profile)='object' and octet_length(profile::text)<100000),
  add column revision bigint not null default 1,
  add column applied uuid[] not null default '{}' check(cardinality(applied)<=128);
grant update(profile,applied) on public.user_pantry to authenticated;
create function public.bump_pantry_revision() returns trigger language plpgsql
set search_path=pg_catalog as $$
begin
  new.revision := old.revision + 1;
  return new;
end $$;
revoke all on function public.bump_pantry_revision() from public,anon,authenticated;
create trigger bump_pantry_revision before update on public.user_pantry
for each row execute function public.bump_pantry_revision();
notify pgrst,'reload schema';
