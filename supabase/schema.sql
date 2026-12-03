-- Safe to run multiple times (idempotent). Run the whole file in Supabase > SQL Editor.
create table if not exists products(id uuid primary key default gen_random_uuid(),slug text unique not null,name text not null,description text,price int not null,unit text default 'per dozen',image_url text,stock int default 100,active boolean default true,created_at timestamptz default now());
create table if not exists orders(id uuid primary key default gen_random_uuid(),order_no text unique not null,name text,phone text,email text,address text,city text,notes text,items jsonb,total int,status text default 'Pending',courier text,tracking_no text,tracking_note text,created_at timestamptz default now(),updated_at timestamptz default now());
create table if not exists admins(email text primary key);
alter table orders add column if not exists email text;
alter table products enable row level security;
alter table orders enable row level security;
alter table admins enable row level security;
create or replace function is_admin() returns boolean language sql security definer stable as $$ select exists(select 1 from admins where email=auth.jwt()->>'email') $$;
drop policy if exists "read products" on products;
drop policy if exists "admin products" on products;
drop policy if exists "admin orders" on orders;
create policy "read products" on products for select using(active or is_admin());
create policy "admin products" on products for all using(is_admin()) with check(is_admin());
create policy "admin orders" on orders for all using(is_admin()) with check(is_admin());
drop function if exists place_order(text,text,text,text,text,jsonb);
create or replace function place_order(p_name text,p_phone text,p_email text,p_address text,p_city text,p_notes text,p_items jsonb) returns text language plpgsql security definer as $$
declare v_no text:='AQC-'||to_char(now(),'YYMMDD')||'-'||lpad((floor(random()*9000)+1000)::text,4,'0'); v_total int; v_items jsonb;
begin
 select sum(p.price*(i->>'qty')::int),jsonb_agg(jsonb_build_object('name',p.name,'price',p.price,'qty',(i->>'qty')::int)) into v_total,v_items
 from jsonb_array_elements(p_items) i join products p on p.id=(i->>'id')::uuid and p.active;
 if v_total is null then raise exception 'empty order'; end if;
 insert into orders(order_no,name,phone,email,address,city,notes,items,total) values(v_no,p_name,p_phone,p_email,p_address,p_city,p_notes,v_items,v_total);
 return v_no;
end $$;
create or replace function track_order(p_no text,p_phone text) returns table(order_no text,status text,courier text,tracking_no text,tracking_note text,total int,items jsonb,updated_at timestamptz) language sql security definer as $$ select o.order_no,o.status,o.courier,o.tracking_no,o.tracking_note,o.total,o.items,o.updated_at from orders o where o.order_no=p_no and o.phone=p_phone $$;
grant execute on function place_order(text,text,text,text,text,text,jsonb) to anon,authenticated;
grant execute on function track_order(text,text) to anon,authenticated;
insert into storage.buckets(id,name,public) values('products','products',true) on conflict (id) do nothing;
drop policy if exists "public img" on storage.objects;
drop policy if exists "admin img" on storage.objects;
create policy "public img" on storage.objects for select using(bucket_id='products');
create policy "admin img" on storage.objects for all using(bucket_id='products' and is_admin()) with check(bucket_id='products' and is_admin());
create table if not exists store_settings(id int primary key default 1 check(id=1),seller_name text,seller_address text,seller_phone text,seller_email text,seller_tax_id text,receipt_note text);
alter table store_settings enable row level security;
drop policy if exists "admin settings" on store_settings;
create policy "admin settings" on store_settings for all using(is_admin()) with check(is_admin());
insert into store_settings(id,seller_name,seller_address) values(1,'Al Qamar Citrus','Sargodha, Punjab, Pakistan') on conflict (id) do nothing;
-- Make yourself admin (use the SAME email as your Supabase Auth user):
insert into admins values('ahmadlatifxss@gmail.com') on conflict do nothing;
