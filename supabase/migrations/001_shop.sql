create table stores(id integer primary key,name text not null);
create table categories(id integer primary key,name text not null);
create table products(id integer primary key,category integer references categories,name text not null,brand text not null,unit text not null,price integer not null check(price>0),mrp integer not null check(mrp>=price));
create table inventory(store integer references stores,item integer references products,qty integer not null check(qty>=0),primary key(store,item));
create table staff(uid uuid primary key references auth.users,role text check(role in ('seller','admin','delivery')),store integer references stores);
create table orders(id uuid primary key,owner uuid not null references auth.users,store integer not null references stores,address text not null,slot text not null,delivery_day date not null default ((now() at time zone 'Asia/Kolkata')::date+1),payment text not null,total integer not null,status integer not null default 0,date timestamptz default now(),driver uuid references staff,refund text,provider text unique,paid boolean not null default false);
create index customer_orders on orders(owner,date desc);
create table order_items(order_id uuid references orders,item integer references products,qty integer not null check(qty>0),price integer not null,primary key(order_id,item));
create table payment_events(id text primary key,provider text not null,created timestamptz default now());
create table audit_log(id bigint generated always as identity primary key,actor uuid,action text,created timestamptz default now());
create table households(id uuid primary key default gen_random_uuid(),owner uuid references auth.users not null,cart jsonb default '{}');
create table members(household uuid references households,uid uuid references auth.users,primary key(household,uid));
do $$ declare t text;begin
foreach t in array array['stores','categories','products','inventory','staff','orders','order_items','payment_events','audit_log','households','members'] loop
execute format('alter table %I enable row level security',t);
execute format('revoke all on %I from anon, authenticated',t);
execute format('grant all on %I to service_role',t);end loop;end $$;
grant select on orders,order_items,members,households to authenticated;
create policy own_orders on orders for select to authenticated using(owner=auth.uid());
create policy own_items on order_items for select to authenticated using(exists(select 1 from orders where id=order_id and owner=auth.uid()));
create policy membership on members for select to authenticated using(uid=auth.uid());
create policy shared on households for select to authenticated using(owner=auth.uid() or exists(select 1 from members where household=households.id and uid=auth.uid()));
grant update(cart) on households to authenticated;
create policy shared_edit on households for update to authenticated using(owner=auth.uid() or exists(select 1 from members where household=households.id and uid=auth.uid()));

create function reserve_order(actor uuid,p jsonb) returns orders language plpgsql set search_path=public,pg_temp as $$
declare o orders; s int:=(p->>'store')::int; r record; amount int:=0; rate int:=0; day date:=(now() at time zone 'Asia/Kolkata')::date+1;
begin
perform pg_advisory_xact_lock(555,s);
select * into o from orders where id=(p->>'id')::uuid;
if found then
if o.owner<>actor or o.store<>s or o.total<>(p->>'total')::int or o.payment<>p->>'payment' or o.status=6 then raise exception 'duplicate';end if;
return o;end if;
if (select count(*) from orders where store=s and delivery_day=day and slot=p->>'slot' and status<5)>=10 then raise exception 'slot full';end if;
insert into orders(id,owner,store,address,slot,payment,total,driver) values((p->>'id')::uuid,actor,s,p->>'address',p->>'slot',p->>'payment',(p->>'total')::int,(select uid from staff where store=s and role='delivery' order by uid limit 1)) returning * into o;
for r in select key::int i,value::int n from jsonb_each_text(p->'cart') order by key::int loop
update inventory set qty=qty-r.n where store=s and item=r.i and qty>=r.n;
if not found then raise exception 'insufficient stock';end if;
insert into order_items select o.id,id,r.n,price from products where id=r.i;
amount:=amount+r.n*(select price from products where id=r.i);
end loop;
if amount>=300 and p->>'code' ~ '^SAVE(10|[1-9])$' then rate:=substring(p->>'code' from 5)::int;end if;
if amount<=0 or amount+(case when amount<499 then 35 else 0 end)-least(150,amount*rate/100)<>o.total then raise exception 'invalid total';end if;
insert into audit_log(actor,action) values(actor,'reserve '||o.id);return o;
end $$;
create function move_order(actor uuid,oid uuid,expected int) returns void language plpgsql set search_path=public,pg_temp as $$
declare o orders; u staff;begin
select * into strict o from orders where id=oid for update;
select * into u from staff where uid=actor;
if o.status<>expected or expected>=5 then raise exception 'invalid status';end if;
if actor=o.owner and expected<3 then
update inventory i set qty=i.qty+l.qty from order_items l where l.order_id=oid and i.item=l.item and i.store=o.store;
update orders set status=6,refund=case when paid then 'Requested' end where id=oid;
elsif (o.payment='COD' or o.paid) and (u.role='admin' or (u.role='seller' and u.store=o.store and expected<3) or (u.role='delivery' and o.driver=actor and expected>=3)) then
update orders set status=status+1 where id=oid;
else raise exception 'denied';end if;
insert into audit_log(actor,action) values(actor,'transition '||oid);
end $$;
create function capture_order(event_id text,provider_id text,paise int) returns void language plpgsql set search_path=public,pg_temp as $$
begin
insert into payment_events(id,provider) values(event_id,provider_id) on conflict do nothing;
if not found then return;end if;
update orders set paid=true,refund=case when status=6 then 'Requested' else refund end where provider=provider_id and total*100=paise;
if not found then raise exception 'payment mismatch';end if;
end $$;
revoke execute on function reserve_order(uuid,jsonb),move_order(uuid,uuid,int),capture_order(text,text,int) from public,anon,authenticated;
grant execute on function reserve_order(uuid,jsonb),move_order(uuid,uuid,int),capture_order(text,text,int) to service_role;

