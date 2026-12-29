create table public.customer_carts (
  owner uuid primary key references auth.users(id) on delete cascade,
  items jsonb not null default '{}',
  recent uuid[] not null default '{}'
);
alter table public.customer_carts enable row level security;
revoke all on public.customer_carts from public, anon, authenticated;
create policy cart_owner on public.customer_carts for select to authenticated using (owner=auth.uid());

-- Apply changes under one row lock. Retried requests must not add the same items twice.
create function public.sync_cart(account_id uuid, changes jsonb)
returns jsonb language plpgsql security definer set search_path=pg_catalog,pg_temp as $$
declare
  contents jsonb; seen uuid[]; change jsonb; entry record;
  op uuid; qty int; current_qty int;
begin
  if auth.uid() is null or account_id is distinct from auth.uid()
    or jsonb_typeof(changes) is distinct from 'array' or jsonb_array_length(changes)>64
    then raise exception 'invalid cart'; end if;
  if changes='[]'::jsonb then
    return coalesce((select items from public.customer_carts where owner=account_id),'{}');
  end if;
  insert into public.customer_carts(owner) values(account_id) on conflict do nothing;
  select items,recent into contents,seen from public.customer_carts where owner=account_id for update;
  for change in select value from jsonb_array_elements(changes) loop
    op := (change->>'id')::uuid;
    if op is null then raise exception 'missing operation'; end if;
    if op=any(seen) then continue; end if;
    for entry in select * from jsonb_each_text(change->'items') loop
      if entry.key !~ '^(0|[1-9][0-9]{0,5})$' or entry.value is null or entry.value !~ '^-?[0-9]{1,5}$'
        then raise exception 'invalid quantity'; end if;
      if not exists(select 1 from public.products where id=entry.key::int) then continue; end if;
      current_qty := coalesce((contents->>entry.key)::int,0);
      qty := case when change->>'mode'='import' then greatest(current_qty,entry.value::int)
                  else current_qty+entry.value::int end;
      if qty<=0 then contents := contents-entry.key;
      else contents := jsonb_set(contents,array[entry.key],to_jsonb(least(qty,9999))); end if;
    end loop;
    seen := array_prepend(op,seen[1:255]);
  end loop;
  update public.customer_carts set items=contents,recent=seen where owner=account_id;
  return contents;
end $$;
revoke all on function public.sync_cart(uuid,jsonb) from public,anon;
grant execute on function public.sync_cart(uuid,jsonb) to authenticated;
notify pgrst,'reload schema';
