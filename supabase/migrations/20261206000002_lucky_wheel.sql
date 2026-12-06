-- DEUTSCH KOMPASS · Lucky Wheel (discount wheel after the learning assessment)
-- The outcome is drawn on the server, once per assessment and once per account.
-- Coupons apply at checkout through submit_payment; the payment review keeps them in sync.

-- 1. Campaign versions: changing the odds creates a new version, old results keep their campaign.
create table if not exists public.wheel_campaigns (
  id uuid primary key default gen_random_uuid(),
  version int not null,
  is_active boolean not null default false,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);
create unique index if not exists wheel_campaigns_one_active on public.wheel_campaigns(is_active) where is_active;

create table if not exists public.wheel_outcomes (
  id bigserial primary key,
  campaign_id uuid not null references public.wheel_campaigns(id) on delete cascade,
  discount_pct int not null check (discount_pct in (50,60,100)),
  weight_bp int not null check (weight_bp > 0),
  unique (campaign_id, discount_pct)
);

-- 2. Spins and coupons
create table if not exists public.wheel_spins (
  id uuid primary key default gen_random_uuid(),
  assessment_id uuid not null unique references public.assessments(id) on delete cascade,
  user_id uuid references auth.users(id) on delete cascade,
  guest_token uuid,
  campaign_id uuid not null references public.wheel_campaigns(id),
  discount_pct int not null check (discount_pct in (50,60,100)),
  created_at timestamptz not null default now()
);
create unique index if not exists wheel_spins_one_per_account on public.wheel_spins(user_id) where user_id is not null;

create table if not exists public.coupons (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  spin_id uuid not null unique references public.wheel_spins(id) on delete cascade,
  user_id uuid references auth.users(id) on delete cascade,
  guest_token uuid,
  discount_pct int not null check (discount_pct in (50,60,100)),
  status text not null default 'active' check (status in ('pending_review','active','reserved','used','expired','revoked')),
  valid_until timestamptz not null,
  payment_request_id uuid,
  created_at timestamptz not null default now()
);
create index if not exists coupons_user_idx on public.coupons(user_id);

alter table public.payment_requests add column if not exists coupon_id uuid references public.coupons(id);
alter table public.payment_requests add column if not exists discount_pct int;
alter table public.payment_requests add column if not exists base_amount_uzs int;

alter table public.wheel_campaigns enable row level security;
alter table public.wheel_outcomes enable row level security;
alter table public.wheel_spins enable row level security;
alter table public.coupons enable row level security;

drop policy if exists wheel_spins_owner on public.wheel_spins;
create policy wheel_spins_owner on public.wheel_spins for select to authenticated using (user_id = auth.uid());
drop policy if exists coupons_owner on public.coupons;
create policy coupons_owner on public.coupons for select to authenticated using (user_id = auth.uid());

-- 3. Seed campaign v1: 89% 50%, 10% 60%, 1% 100% (weights in basis points, sum 10000)
insert into public.wheel_campaigns (version, is_active) select 1, true
  where not exists (select 1 from public.wheel_campaigns);
insert into public.wheel_outcomes (campaign_id, discount_pct, weight_bp)
  select c.id, o.d, o.w from public.wheel_campaigns c
  cross join (values (50,8900),(60,1000),(100,100)) as o(d,w)
  where c.version = 1 and not exists (select 1 from public.wheel_outcomes x where x.campaign_id = c.id);

-- 4. Helpers
create or replace function public.wheel_payload(p_spin uuid)
returns jsonb language sql security definer set search_path = public stable as $$
  select jsonb_build_object(
    'spin_id', s.id, 'discount_pct', s.discount_pct,
    'coupon', jsonb_build_object('code', c.code, 'status', c.status, 'discount_pct', c.discount_pct, 'valid_until', c.valid_until))
  from public.wheel_spins s join public.coupons c on c.spin_id = s.id
  where s.id = p_spin
$$;

-- Returns the spin for an assessment (or the account's spin), creating it on the first call only.
create or replace function public.wheel_spin(p_assessment uuid, p_token uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare a public.assessments; sp public.wheel_spins; camp uuid; r int; acc int := 0; pick int; me uuid := auth.uid(); o record;
begin
  select * into a from public.assessments x
    where x.id = p_assessment and (x.guest_token = p_token or (me is not null and x.user_id = me));
  if a.id is null then raise exception 'not_found'; end if;
  if a.status <> 'completed' then raise exception 'assessment_not_completed'; end if;

  select * into sp from public.wheel_spins s where s.assessment_id = p_assessment;
  if sp.id is null and me is not null then
    select * into sp from public.wheel_spins s where s.user_id = me;
  end if;
  if sp.id is not null then return public.wheel_payload(sp.id); end if;

  select id into camp from public.wheel_campaigns where is_active limit 1;
  if camp is null then raise exception 'wheel_not_configured'; end if;

  r := floor(random() * 10000)::int;
  for o in select discount_pct, weight_bp from public.wheel_outcomes where campaign_id = camp order by discount_pct loop
    acc := acc + o.weight_bp;
    if r < acc then pick := o.discount_pct; exit; end if;
  end loop;
  if pick is null then raise exception 'wheel_not_configured'; end if;

  insert into public.wheel_spins (assessment_id, user_id, guest_token, campaign_id, discount_pct)
    values (p_assessment, me, p_token, camp, pick) returning * into sp;
  insert into public.coupons (code, spin_id, user_id, guest_token, discount_pct, status, valid_until)
    values (upper(substr(md5(gen_random_uuid()::text), 1, 10)), sp.id, me, p_token, pick,
            case when pick = 100 then 'pending_review' else 'active' end, now() + interval '7 days');
  return public.wheel_payload(sp.id);
end $$;

create or replace function public.wheel_get(p_assessment uuid, p_token uuid)
returns jsonb language plpgsql security definer set search_path = public stable as $$
declare sp uuid; me uuid := auth.uid();
begin
  select s.id into sp from public.wheel_spins s
    where s.assessment_id = p_assessment
      and exists (select 1 from public.assessments x where x.id = p_assessment and (x.guest_token = p_token or (me is not null and x.user_id = me)));
  if sp is null and me is not null then
    select s.id into sp from public.wheel_spins s where s.user_id = me;
  end if;
  if sp is null then return null; end if;
  return public.wheel_payload(sp);
end $$;

-- Checks a coupon before checkout (shows the real price). Only the owner may use it.
create or replace function public.coupon_check(p_code text)
returns jsonb language plpgsql security definer set search_path = public stable as $$
declare c public.coupons; me uuid := auth.uid();
begin
  if me is null then raise exception 'signin'; end if;
  select * into c from public.coupons where code = upper(btrim(coalesce(p_code, ''))) and user_id = me;
  if c.id is null or c.status <> 'active' or c.valid_until <= now() then raise exception 'coupon_invalid'; end if;
  return jsonb_build_object('code', c.code, 'discount_pct', c.discount_pct, 'valid_until', c.valid_until);
end $$;

-- Claim: a guest assessment also brings its spin and coupon to the account.
create or replace function public.assessment_claim(p_id uuid, p_token uuid)
returns public.assessments language plpgsql security definer set search_path = public as $$
declare r public.assessments; me uuid := auth.uid();
begin
  if me is null then raise exception 'not_signed_in'; end if;
  update public.assessments a set user_id = me, updated_at = now()
    where a.id = p_id and a.guest_token = p_token and a.user_id is null
    returning a.* into r;
  if not found then
    select a.* into r from public.assessments a where a.id = p_id and a.user_id = me;
  end if;
  if r.id is not null then
    update public.wheel_spins s set user_id = me
      where s.assessment_id = p_id and s.user_id is null
        and not exists (select 1 from public.wheel_spins o where o.user_id = me);
    update public.coupons c set user_id = me
      where c.spin_id in (select id from public.wheel_spins where assessment_id = p_id) and c.user_id is null;
  end if;
  return r;
end $$;

-- 5. Checkout: the coupon is reserved with the payment and applied on top of the promo or plan price.
drop function if exists public.submit_payment(uuid, uuid, text, text, integer, text, date);
create function public.submit_payment(p_plan uuid, p_method uuid, p_path text, p_mime text, p_size integer, p_txn text, p_paid date, p_coupon text default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); pl record; amount int; base int; orig int; promo uuid; rid uuid; cp public.coupons; txn text := nullif(btrim(coalesce(p_txn,'')), '');
begin
  if me is null then raise exception 'signin' using errcode = '42501'; end if;
  select * into pl from subscription_plans where id = p_plan and is_active;
  if pl.id is null then raise exception 'plan_not_available'; end if;
  if p_method is not null and not exists (select 1 from payment_methods where id = p_method and is_active) then raise exception 'method_not_available'; end if;
  if left(coalesce(p_path,''), length(me::text) + 1) <> me::text || '/' then raise exception 'bad_receipt_path'; end if;
  if not exists (select 1 from storage.objects o where o.bucket_id = 'payment-receipts' and o.name = p_path) then raise exception 'receipt_missing'; end if;
  if p_mime not in ('image/jpeg','image/png','image/webp') or p_size <= 0 or p_size > 5242880 then raise exception 'bad_receipt_file'; end if;
  if exists (select 1 from payment_requests where user_id = me and status = 'pending') then raise exception 'pending_exists'; end if;
  if txn is not null and exists (select 1 from payment_requests where transaction_id = txn and status in ('pending','approved')) then raise exception 'duplicate_transaction'; end if;
  select p.id, p.price_uzs into promo, amount from promotions p
    where p.plan_id = pl.id and p.is_active and now() between p.starts_at and p.ends_at order by p.price_uzs asc limit 1;
  if promo is null then amount := pl.price_uzs; end if;
  base := amount;
  if nullif(btrim(coalesce(p_coupon,'')), '') is not null then
    select * into cp from coupons where code = upper(btrim(p_coupon)) and user_id = me;
    if cp.id is null or cp.status <> 'active' or cp.valid_until <= now() then raise exception 'coupon_invalid'; end if;
    amount := floor(base * (100 - cp.discount_pct) / 100.0)::int;
  end if;
  orig := coalesce(pl.original_price_uzs, pl.price_uzs);
  insert into payment_requests (user_id, plan_id, promo_id, plan_snapshot, amount_uzs, payment_method_id, transaction_id, paid_on,
    screenshot_path, screenshot_mime, screenshot_size, status, coupon_id, discount_pct, base_amount_uzs)
  values (me, pl.id, promo, jsonb_build_object('code', pl.code, 'name', pl.name, 'duration_days', pl.duration_days, 'price_uzs', pl.price_uzs, 'original_price_uzs', orig),
    amount, p_method, txn, coalesce(p_paid, current_date), p_path, p_mime, p_size, 'pending',
    cp.id, case when cp.id is not null then cp.discount_pct end, case when cp.id is not null then base end)
  returning id into rid;
  if cp.id is not null then update coupons set status = 'reserved', payment_request_id = rid where id = cp.id; end if;
  insert into notifications (user_id, kind, title, body) values (me, 'payment_submitted', 'To‘lov yuborildi',
    'To‘lovingiz tekshirilmoqda. Administrator tasdiqlashini kuting.');
  insert into email_outbox (user_id, to_email, subject, body)
    select me, u.email, 'Deutsch Kompass: to‘lov qabul qilindi', 'To‘lovingiz tekshirilmoqda. Administrator tasdiqlagach Premium ochiladi.'
    from auth.users u where u.id = me;
  return rid;
end $$;

-- Coupon state follows the payment review: approved -> used, rejected -> available again.
create or replace function public.wheel_coupon_sync() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.coupon_id is null or old.status is not distinct from new.status then return new; end if;
  if new.status = 'approved' then update coupons set status = 'used' where id = new.coupon_id; end if;
  if new.status = 'rejected' then update coupons set status = 'active', payment_request_id = null where id = new.coupon_id and status in ('reserved','used'); end if;
  return new;
end $$;
drop trigger if exists wheel_coupon_sync on public.payment_requests;
create trigger wheel_coupon_sync after update of status on public.payment_requests for each row execute function public.wheel_coupon_sync();

-- 6. Admin: statistics, new odds version, approving a 100% coupon
create or replace function public.wheel_admin_stats(p_days int default 30)
returns jsonb language plpgsql security definer set search_path = public stable as $$
declare res jsonb; since timestamptz := now() - make_interval(days => greatest(1, p_days));
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  select jsonb_build_object(
    'spins', (select count(*) from wheel_spins where created_at >= since),
    'by_discount', coalesce((select jsonb_object_agg(d::text, n) from (select discount_pct d, count(*) n from wheel_spins where created_at >= since group by discount_pct) x), '{}'::jsonb),
    'coupons_pending_review', (select count(*) from coupons where status = 'pending_review'),
    'coupons_active', (select count(*) from coupons where status = 'active'),
    'coupons_reserved', (select count(*) from coupons where status = 'reserved'),
    'coupons_used', (select count(*) from coupons where status = 'used'),
    'discount_value_uzs', coalesce((select sum(base_amount_uzs - amount_uzs) from payment_requests where coupon_id is not null and status = 'approved' and reviewed_at >= since), 0),
    'coupon_payments_approved', (select count(*) from payment_requests where coupon_id is not null and status = 'approved' and reviewed_at >= since),
    'spin_to_purchase_pct', (select case when count(*) = 0 then 0 else round(100.0 * count(*) filter (where c.status = 'used') / count(*), 1) end
                             from wheel_spins s join coupons c on c.spin_id = s.id where s.created_at >= since),
    'campaigns', coalesce((select jsonb_agg(jsonb_build_object('version', v.version, 'active', v.is_active,
                      'outcomes', (select jsonb_object_agg(o.discount_pct::text, o.weight_bp) from wheel_outcomes o where o.campaign_id = v.id),
                      'spins', (select count(*) from wheel_spins s where s.campaign_id = v.id)) order by v.version desc)
                      from wheel_campaigns v), '[]'::jsonb),
    'recent_coupons', coalesce((select jsonb_agg(x order by x.created_at desc) from (
                      select c.code, c.discount_pct, c.status, c.created_at from coupons c order by c.created_at desc limit 30) x), '[]'::jsonb)
  ) into res;
  return res;
end $$;

create or replace function public.wheel_admin_set_odds(p_outcomes jsonb)
returns int language plpgsql security definer set search_path = public as $$
declare v int; camp uuid; el jsonb; total int := 0;
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  for el in select * from jsonb_array_elements(p_outcomes) loop
    if (el->>'discount_pct')::int not in (50,60,100) then raise exception 'bad_discount'; end if;
    if (el->>'weight_bp')::int <= 0 then raise exception 'bad_weight'; end if;
    total := total + (el->>'weight_bp')::int;
  end loop;
  if total <> 10000 then raise exception 'weights_must_sum_10000'; end if;
  select coalesce(max(version), 0) + 1 into v from wheel_campaigns;
  update wheel_campaigns set is_active = false where is_active;
  insert into wheel_campaigns (version, is_active, created_by) values (v, true, auth.uid()) returning id into camp;
  insert into wheel_outcomes (campaign_id, discount_pct, weight_bp)
    select camp, (e->>'discount_pct')::int, (e->>'weight_bp')::int from jsonb_array_elements(p_outcomes) e;
  return v;
end $$;

create or replace function public.wheel_admin_approve_coupon(p_coupon uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  update coupons set status = 'active' where id = p_coupon and status = 'pending_review';
  if not found then raise exception 'not_pending'; end if;
end $$;

-- 7. Grants: clients reach these only through the functions above.
revoke all on function public.wheel_spin(uuid, uuid) from public;
revoke all on function public.wheel_get(uuid, uuid) from public;
revoke all on function public.coupon_check(text) from public;
revoke all on function public.submit_payment(uuid, uuid, text, text, integer, text, date, text) from public;
revoke all on function public.wheel_admin_stats(int) from public;
revoke all on function public.wheel_admin_set_odds(jsonb) from public;
revoke all on function public.wheel_admin_approve_coupon(uuid) from public;
revoke all on function public.wheel_payload(uuid) from public;
revoke all on function public.assessment_claim(uuid, uuid) from public;
grant execute on function public.wheel_spin(uuid, uuid) to anon, authenticated;
grant execute on function public.wheel_get(uuid, uuid) to anon, authenticated;
grant execute on function public.coupon_check(text) to authenticated;
grant execute on function public.submit_payment(uuid, uuid, text, text, integer, text, date, text) to authenticated;
grant execute on function public.wheel_admin_stats(int) to authenticated;
grant execute on function public.wheel_admin_set_odds(jsonb) to authenticated;
grant execute on function public.wheel_admin_approve_coupon(uuid) to authenticated;
revoke execute on function public.assessment_claim(uuid, uuid) from anon;
