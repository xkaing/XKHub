-- Administrator authorization uses the verified Auth record, never editable user metadata.
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from auth.users
    where id = (select auth.uid())
      and lower(email) = 'xk.ai@icloud.com'
      and email_confirmed_at is not null
      and deleted_at is null
      and (banned_until is null or banned_until < now())
  );
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated, service_role;

-- Keep individual records private. The public homepage uses aggregates only.
create or replace function public.public_model_chart_data()
returns jsonb language sql stable security definer set search_path = '' as $$
select jsonb_build_object(
  'monthly', coalesce((select jsonb_agg(t order by month) from (
    select to_char(purchase_date, 'YYYY/MM') as month, count(*) as count, coalesce(sum(purchase_price),0) amount
    from public.model_items where purchase_date is not null group by 1
  ) t), '[]'::jsonb),
  'series', coalesce((select jsonb_agg(t order by value desc, name) from (
    select coalesce(series, '未分类') name, count(*) value from public.model_items group by 1
  ) t), '[]'::jsonb),
  'priceRanges', coalesce((select jsonb_agg(t order by name) from (
    select case when purchase_price < 200 then '1-200' when purchase_price < 400 then '200-400' else '400+' end name,
    sum(purchase_price) value from public.model_items where purchase_price > 0 group by 1
  ) t), '[]'::jsonb)
);
$$;
revoke all on function public.public_model_chart_data() from public;
grant execute on function public.public_model_chart_data() to anon, authenticated, service_role;

do $$
declare entry record; target text;
begin
  for entry in select schemaname, tablename, policyname from pg_policies where schemaname='public'
    and tablename in ('model_items','game_purchases','games','psn_accounts','psn_game_progress','psn_trophy_titles','psn_trophies','psn_title_links','psn_monthly_snapshots','psn_monthly_snapshot_games')
  loop execute format('drop policy %I on %I.%I', entry.policyname, entry.schemaname, entry.tablename); end loop;
  foreach target in array array['model_items','game_purchases','games','psn_accounts','psn_game_progress','psn_trophy_titles','psn_trophies','psn_title_links','psn_monthly_snapshots','psn_monthly_snapshot_games']
  loop
    execute format('revoke all on public.%I from anon, authenticated', target);
    execute format('grant select, insert, update, delete on public.%I to authenticated', target);
    execute format('create policy "administrator access" on public.%I for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()))', target);
  end loop;
end $$;
revoke all on public.psn_auth_tokens from anon, authenticated;

drop policy if exists "model images can be uploaded" on storage.objects;
drop policy if exists "model images can be updated" on storage.objects;
drop policy if exists "model images can be deleted" on storage.objects;
create policy "administrator uploads model images" on storage.objects for insert to authenticated with check (bucket_id='model-images' and (select public.is_admin()));
create policy "administrator updates model images" on storage.objects for update to authenticated using (bucket_id='model-images' and (select public.is_admin())) with check (bucket_id='model-images' and (select public.is_admin()));
create policy "administrator deletes model images" on storage.objects for delete to authenticated using (bucket_id='model-images' and (select public.is_admin()));
alter function public.set_updated_at() set search_path = '';
