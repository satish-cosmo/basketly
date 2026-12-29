-- Customer access to their own orders is unaffected.
alter policy admin_orders on public.orders using (
  (select auth.jwt()->>'aal')='aal2' and exists(select 1 from public.staff where uid=auth.uid() and role='admin')
);
alter policy admin_lines on public.order_items using (
  (select auth.jwt()->>'aal')='aal2' and exists(select 1 from public.staff where uid=auth.uid() and role='admin')
);
alter policy admin_audit on public.audit_log using (
  (select auth.jwt()->>'aal')='aal2' and exists(select 1 from public.staff where uid=auth.uid() and role='admin')
);
alter function public.manage_shop(jsonb) rename to manage_shop_internal;
revoke execute on function public.manage_shop_internal(jsonb) from public,anon,authenticated;
create function public.manage_shop(payload jsonb) returns int language plpgsql security definer
set search_path=pg_catalog,pg_temp as $$
begin
 if (auth.jwt()->>'aal') is distinct from 'aal2' then raise exception 'Second factor required';end if;
 return public.manage_shop_internal(payload);
end $$;
revoke all on function public.manage_shop(jsonb) from public,anon;
grant execute on function public.manage_shop(jsonb) to authenticated;
notify pgrst,'reload schema';
