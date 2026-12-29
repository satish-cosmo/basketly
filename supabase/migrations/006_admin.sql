alter table public.products add column photo int check (photo between 20 and 175),
 add column revision int not null default 1;
grant select on public.staff,public.audit_log to authenticated;
create policy staff_self on public.staff for select to authenticated using(uid=auth.uid());
create policy admin_audit on public.audit_log for select to authenticated
 using(exists(select 1 from public.staff where uid=auth.uid() and role='admin'));
create policy admin_orders on public.orders for select to authenticated
 using(exists(select 1 from public.staff where uid=auth.uid() and role='admin'));
create policy admin_lines on public.order_items for select to authenticated
 using(exists(select 1 from public.staff where uid=auth.uid() and role='admin'));

create function public.shop_catalog() returns jsonb language sql stable security definer set search_path=pg_catalog as $$
 select jsonb_agg(to_jsonb(p)||jsonb_build_object('counts',i.counts) order by p.id)
 from public.products p join (select item,jsonb_agg(qty order by store) counts from public.inventory group by item) i on i.item=p.id
$$;
revoke all on function public.shop_catalog() from public;
grant execute on function public.shop_catalog() to anon,authenticated,service_role;

create function public.manage_shop(payload jsonb) returns int language plpgsql security definer set search_path=pg_catalog,pg_temp as $$
declare actor uuid:=auth.uid(); task text:=payload->>'action'; item_id int:=(payload->>'item')::int;
 s int:=(payload->>'store')::int; n int:=(payload->>'qty')::int; v jsonb:=payload->'product';
begin
 if not exists(select 1 from public.staff where uid=actor and role='admin') then raise exception 'admin required'; end if;
 if task='product' then
   if coalesce(length(trim(v->>'name')),0) not between 1 and 90 or coalesce(length(trim(v->>'brand')),0) not between 1 and 60
      or coalesce(length(trim(v->>'unit')),0) not between 1 and 40 or (v->>'category') is null
      or (v->>'mrp')::int>1000000 then raise exception 'invalid product';end if;
   if item_id is null then
     lock table public.products in share row exclusive mode;
     select max(id)+1 into item_id from public.products;
     insert into public.products(id,name,brand,unit,category,price,mrp,photo)
       values(item_id,trim(v->>'name'),trim(v->>'brand'),trim(v->>'unit'),(v->>'category')::int,(v->>'price')::int,(v->>'mrp')::int,(v->>'photo')::int);
     if n not between 0 and 9999 or s is null or s not between 0 and 2 then raise exception 'invalid stock';end if;
     insert into public.inventory(store,item,qty) select id,item_id,case when id=s then n else 0 end from public.stores;
   else
     update public.products set name=trim(v->>'name'),brand=trim(v->>'brand'),unit=trim(v->>'unit'),category=(v->>'category')::int,
       price=(v->>'price')::int,mrp=(v->>'mrp')::int,photo=(v->>'photo')::int,revision=revision+1
       where id=item_id and revision=(v->>'revision')::int;
     if not found then raise exception 'stale product';end if;
   end if;
 elsif task='stock' then
   update public.inventory set qty=n where item=item_id and store=s and n between 0 and 9999 and qty=(payload->>'previous')::int;
   if not found then raise exception 'stale stock';end if;
 elsif task='status' then
   if (payload->>'status') is null or (payload->>'status')::int not between 0 and 4 then raise exception 'invalid stage';end if;
   update public.orders set status=status+1 where id=(payload->>'id')::uuid and status=(payload->>'status')::int and (payment='COD' or paid);
   if not found then raise exception 'invalid transition';end if;
   insert into public.audit_log(actor,action) values(actor,'Order '||(payload->>'id')||' advanced from '||(payload->>'status'));
   return 1;
 else raise exception 'invalid action';end if;
 insert into public.audit_log(actor,action) values(actor,task||' #'||item_id||case when task='stock' then ' store '||s||' qty '||n else ' price '||(v->>'price') end);
 return item_id;
end $$;
revoke all on function public.manage_shop(jsonb) from public,anon;
grant execute on function public.manage_shop(jsonb) to authenticated;
notify pgrst,'reload schema';
