grant select on public.inventory to anon, authenticated;
create policy catalog_stock on public.inventory for select to anon,authenticated using(true);
grant insert,update(owner,contents) on public.user_pantry to authenticated;
create policy pantry_insert on public.user_pantry for insert to authenticated with check(owner=auth.uid());
create policy pantry_update on public.user_pantry for update to authenticated using(owner=auth.uid()) with check(owner=auth.uid());

create function public.customer_order(p jsonb) returns void
language plpgsql security definer set search_path=pg_catalog,pg_temp as $$
declare actor uuid := auth.uid();
begin
if actor is null or p->>'payment' is distinct from 'COD'
 or coalesce(p->>'slot','') not in ('Tomorrow • 7–10 am','Tomorrow • 12–3 pm','Tomorrow • 5–8 pm')
 or length(coalesce(p->>'address','')) not between 18 and 400
 or p->>'address' !~ '^.+ · [6-9][0-9]{9} · .+ · 53420[1-4]$'
 or jsonb_typeof(p->'cart') is distinct from 'object'
 or exists(select 1 from jsonb_each_text(p->'cart') where value is null or value !~ '^[1-9][0-9]{0,3}$')
 then raise exception 'invalid order'; end if;
perform public.reserve_order(actor,p);
end $$;
create function public.customer_cancel(oid uuid, expected integer) returns void
language plpgsql security definer set search_path=pg_catalog,pg_temp as $$
begin
if expected is null or expected not between 0 and 2 or not exists(
 select 1 from public.orders where id=oid and owner=auth.uid()
) then raise exception 'invalid cancellation'; end if;
perform public.move_order(auth.uid(),oid,expected);
end $$;
revoke all on function public.customer_order(jsonb), public.customer_cancel(uuid,int) from public, anon;
grant execute on function public.customer_order(jsonb), public.customer_cancel(uuid,int) to authenticated;
notify pgrst,'reload schema';
