-- BolKhata schema. Paste once into the Supabase SQL editor on a new project.
-- Also enable: Authentication > Sign In / Providers > Anonymous sign-ins.

create table shops (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique default auth.uid() references auth.users(id) on delete cascade,
  name text not null default 'Meri Dukaan',
  upi_id text,
  language text not null default 'hi-IN',
  created_at timestamptz not null default now()
);

create table customers (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references shops(id) on delete cascade,
  name text not null,
  phone text check (phone ~ '^[0-9]{10}$'),
  aliases text[] not null default '{}',
  created_at timestamptz not null default now(),
  unique (id, shop_id)
);
create index on customers (shop_id);

create table entries (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references shops(id) on delete cascade,
  customer_id uuid not null,
  kind text not null check (kind in ('credit','payment')),
  amount numeric(10,2) not null check (amount > 0),
  items jsonb not null default '[]',
  transcript text,
  parser text,
  created_at timestamptz not null default now(),
  -- composite key: an entry can never point at another shop's customer
  foreign key (customer_id, shop_id) references customers(id, shop_id) on delete cascade
);
create index on entries (customer_id, created_at desc);
create index on entries (shop_id, created_at desc);

create view customer_balances with (security_invoker = on) as
select c.id, c.shop_id, c.name, c.phone, c.aliases,
  coalesce(sum(case when e.kind = 'credit' then e.amount else -e.amount end), 0) as balance,
  max(e.created_at) filter (where e.kind = 'payment') as last_payment_at,
  min(e.created_at) filter (where e.kind = 'credit') as first_credit_at
from customers c left join entries e on e.customer_id = c.id
group by c.id;

alter table shops enable row level security;
alter table customers enable row level security;
alter table entries enable row level security;
create policy own_shop on shops for all to authenticated
  using (owner_id = (select auth.uid()));
create policy own_customers on customers for all to authenticated
  using (shop_id in (select id from shops where owner_id = (select auth.uid())));
create policy own_entries on entries for all to authenticated
  using (shop_id in (select id from shops where owner_id = (select auth.uid())));

grant select, insert, update, delete on shops, customers, entries to authenticated;
grant select on customer_balances to authenticated;

-- Public pay page: the WhatsApp recipient has no session, so expose only these fields.
create function get_pay_info(cid uuid)
returns table (shop_name text, upi_id text, amount numeric)
language sql stable security definer set search_path = '' as $$
  select s.name, s.upi_id,
    greatest(coalesce(sum(case when e.kind = 'credit' then e.amount else -e.amount end), 0), 0)
  from public.customers c
  join public.shops s on s.id = c.shop_id
  left join public.entries e on e.customer_id = c.id
  where c.id = cid
  group by s.id;
$$;
revoke execute on function get_pay_info(uuid) from public;
grant execute on function get_pay_info(uuid) to anon, authenticated;

-- Try Demo: 8 customers, 40 entries, 2 overdue. Safe to call twice.
-- Phones stay null so a judge cannot message a stranger.
create function seed_demo_shop() returns uuid
language plpgsql set search_path = '' as $$
declare sid uuid; cid uuid; r record; i int;
  goods text[] := array['doodh','atta','chawal','chai patti','cheeni','tel','dal','sabun'];
begin
  insert into public.shops (name, upi_id) values ('Sharma Kirana Store', 'demo@example')
    on conflict (owner_id) do nothing returning id into sid;
  if sid is null then
    select id into sid from public.shops where owner_id = auth.uid();
    return sid;
  end if;
  for r in select * from (values
    ('Ramesh',  array[620,480,530,300], array[28,19,10,0], 500, 6),
    ('Sunita',  array[340,410,390,240], array[26,17,8,1],  400, 0),
    ('Arjun',   array[260,350,300,250], array[25,16,7,0],  400, 4),
    ('Mohan',   array[180,220,160,120], array[27,18,12,3], 100, 21),
    ('Iqbal',   array[150,210,130,140], array[29,20,11,5], 150, 18),
    ('Fatima',  array[200,180,220,150], array[24,15,9,2],  400, 3),
    ('Lakshmi', array[120,160,140,100], array[23,14,8,1],  300, 2),
    ('Priya',   array[90,110,80,60],    array[22,13,6,2],  340, 1)
  ) as t(name, credits, days, paid, paid_day)
  loop
    insert into public.customers (shop_id, name) values (sid, r.name) returning id into cid;
    for i in 1..4 loop
      insert into public.entries (shop_id, customer_id, kind, amount, items, created_at)
      values (sid, cid, 'credit', r.credits[i],
        jsonb_build_array(jsonb_build_object(
          'name', goods[1 + (r.credits[i] / 10 + i) % 8], 'qty', null, 'unit', null)),
        now() - make_interval(days => r.days[i], mins => i));
    end loop;
    insert into public.entries (shop_id, customer_id, kind, amount, created_at)
    values (sid, cid, 'payment', r.paid, now() - make_interval(days => r.paid_day));
  end loop;
  return sid;
end $$;
revoke execute on function seed_demo_shop() from public, anon;
grant execute on function seed_demo_shop() to authenticated;
