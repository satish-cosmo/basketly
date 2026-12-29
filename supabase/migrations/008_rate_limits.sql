create schema if not exists basketly_private;
revoke all on schema basketly_private from public,anon,authenticated;
create table basketly_private.limiter_config(
 singleton boolean primary key default true check(singleton),
 digest bytea not null
);
create table basketly_private.rate_buckets(
 bucket text primary key,
 count integer not null,
 reset_at timestamptz not null
);
create index rate_buckets_expiry on basketly_private.rate_buckets(reset_at);
alter table basketly_private.rate_buckets enable row level security;
alter table basketly_private.limiter_config enable row level security;
revoke all on all tables in schema basketly_private from public,anon,authenticated;

-- Only the server has the dedicated key. It cannot read any customer records.
create function public.consume_limits(proof text, limits jsonb) returns integer
language plpgsql security definer set search_path=pg_catalog,pg_temp as $$
declare spec jsonb; ts timestamptz:=clock_timestamp(); duration int; cap int; used int; until_time timestamptz; wait_for int:=0;
begin
 if not exists (select 1 from basketly_private.limiter_config where digest=sha256(convert_to(proof,'UTF8'))) then raise insufficient_privilege; end if;
 if jsonb_typeof(limits) is distinct from 'array' or jsonb_array_length(limits) not between 1 and 4 then raise exception 'invalid limits';end if;
 for spec in select value from jsonb_array_elements(limits) order by value->>'key' loop
   duration:=(spec->>'seconds')::int;
   cap:=(spec->>'max')::int;
   if duration not between 1 and 3600 or cap not between 1 and 10000 or spec->>'key' !~ '^[0-9a-f]{64}$' then raise exception 'invalid limit';end if;
   insert into basketly_private.rate_buckets as b(bucket,count,reset_at)
   values(spec->>'key',1,ts+make_interval(secs=>duration))
   on conflict(bucket) do update set
    count=case when b.reset_at<=ts then 1 else least(b.count+1,cap+1) end,
    reset_at=case when b.reset_at<=ts then excluded.reset_at else b.reset_at end
   returning count,reset_at into used,until_time;
   if used>cap then wait_for:=greatest(wait_for,ceil(extract(epoch from until_time-ts))::int,1); end if;
 end loop;
 if random()<0.02 then
   delete from basketly_private.rate_buckets where bucket in
   (select bucket from basketly_private.rate_buckets where reset_at<ts-interval '1 minute' limit 500 for update skip locked);
 end if;
 return wait_for;
end $$;
revoke all on function public.consume_limits(text,jsonb) from public,authenticated;
grant execute on function public.consume_limits(text,jsonb) to anon;
notify pgrst,'reload schema';
