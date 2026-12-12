-- Tiwi schema. Run once in Supabase SQL Editor.
create extension if not exists pgcrypto;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique check (email ilike '%@iiita.ac.in'),
  display_name text not null default 'New student',
  name_set boolean not null default false,
  is_admin boolean not null default false,
  is_banned boolean not null default false,
  vulgar_flags int not null default 0,
  lovely_count int not null default 0,
  received_count int not null default 0,
  created_at timestamptz not null default now()
);

create table public.letters (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references public.profiles(id),
  receiver_id uuid not null references public.profiles(id),
  body text not null check (char_length(body) between 10 and 2000),
  rating text check (rating in ('vulgar','unsettling','poor','decent','warm','lovely')),
  created_at timestamptz not null default now(),
  check (sender_id <> receiver_id)
);
create index letters_receiver_idx on public.letters(receiver_id, created_at desc);
create index letters_sender_day_idx on public.letters(sender_id, created_at desc);

create table public.blocks (
  receiver_id uuid not null references public.profiles(id),
  sender_id uuid not null references public.profiles(id),
  created_at timestamptz not null default now(),
  primary key (receiver_id, sender_id)
);

-- public directory: names + public counts only, never emails
create view public.public_profiles as
  select id, display_name, received_count, lovely_count
  from public.profiles where not is_banned and name_set;

-- receiver inbox: no sender_id column, anonymity enforced by the view
create view public.inbox_letters as
  select id, body, rating, created_at from public.letters l
  where l.receiver_id = auth.uid()
    and not exists (select 1 from public.blocks b
                    where b.receiver_id = l.receiver_id and b.sender_id = l.sender_id);

-- admin: who sent to whom (content intentionally excluded)
create view public.admin_letters as
  select l.id as letter_id, l.sender_id, s.display_name as sender_name, s.email as sender_email,
         r.display_name as receiver_name, r.email as receiver_email, l.rating, l.created_at,
         case when l.rating = 'vulgar' then l.body end as flagged_body,
         s.is_banned as sender_banned, s.vulgar_flags as sender_vulgar_flags
  from public.letters l
  join public.profiles s on s.id = l.sender_id
  join public.profiles r on r.id = l.receiver_id
  where exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_admin);

alter table public.profiles enable row level security;
alter table public.letters enable row level security;
alter table public.blocks enable row level security;
-- No direct table policies: all access goes through the views/RPCs above,
-- so hidden sender ids can never be read by receivers.

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.email not ilike '%@iiita.ac.in' then
    raise exception 'Only @iiita.ac.in emails can join Tiwi';
  end if;
  insert into public.profiles (id, email, display_name)
  values (new.id, new.email, split_part(new.email, '@', 1))
  on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.send_letter(receiver uuid, body text)
returns uuid language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); new_id uuid;
begin
  if me is null then raise exception 'Sign in first'; end if;
  if exists (select 1 from profiles where id = me and is_banned) then
    raise exception 'Your account is banned'; end if;
  if not exists (select 1 from profiles where id = me and name_set) then
    raise exception 'Set your public name on your profile before sending letters'; end if;
  if receiver = me then raise exception 'You cannot write to yourself'; end if;
  if not exists (select 1 from profiles where id = receiver and not is_banned and name_set) then
    raise exception 'That person is not on Tiwi'; end if;
  if exists (select 1 from blocks where receiver_id = receiver and sender_id = me) then
    raise exception 'You cannot write to this person'; end if;
  if exists (select 1 from letters where sender_id = me and receiver_id = receiver
             and created_at >= (date_trunc('day', now() at time zone 'Asia/Kolkata') at time zone 'Asia/Kolkata')) then
    raise exception 'One letter to this person per day'; end if;
  if (select count(distinct receiver_id) from letters
      where sender_id = me and created_at >= (date_trunc('day', now() at time zone 'Asia/Kolkata') at time zone 'Asia/Kolkata')) >= 3 then
    raise exception 'You can write to at most 3 people a day'; end if;
  insert into letters (sender_id, receiver_id, body) values (me, receiver, body)
    returning id into new_id;
  update profiles set received_count = received_count + 1 where id = receiver;
  return new_id;
end $$;

create or replace function public.rate_letter(letter uuid, rating_value text)
returns void language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); sender uuid; old_rating text;
begin
  if rating_value not in ('vulgar','unsettling','poor','decent','warm','lovely') then
    raise exception 'Invalid rating'; end if;
  if exists (select 1 from profiles where id = me and is_banned) then
    raise exception 'Your account is banned'; end if;
  select sender_id, rating into sender, old_rating from letters
    where id = letter and receiver_id = me;
  if sender is null then raise exception 'Letter not found'; end if;
  update letters set rating = rating_value where id = letter;
  if rating_value = 'lovely' and coalesce(old_rating,'') <> 'lovely' then
    update profiles set lovely_count = lovely_count + 1 where id = sender;
  elsif old_rating = 'lovely' and rating_value <> 'lovely' then
    update profiles set lovely_count = greatest(lovely_count - 1, 0) where id = sender;
  end if;
  if rating_value = 'vulgar' and coalesce(old_rating,'') <> 'vulgar' then
    update profiles set vulgar_flags = vulgar_flags + 1,
      is_banned = (vulgar_flags + 1 > 3) where id = sender;
  elsif old_rating = 'vulgar' and rating_value <> 'vulgar' then
    update profiles set vulgar_flags = greatest(vulgar_flags - 1, 0) where id = sender;
  end if;
end $$;

create or replace function public.block_sender(letter uuid)
returns void language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); sender uuid;
begin
  select sender_id into sender from letters where id = letter and receiver_id = me;
  if sender is null then raise exception 'Letter not found'; end if;
  insert into blocks (receiver_id, sender_id) values (me, sender)
    on conflict do nothing;
end $$;

create or replace function public.admin_unban(target uuid, clear_flags boolean default true)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from profiles where id = auth.uid() and is_admin) then
    raise exception 'Admins only'; end if;
  update profiles set is_banned = false,
    vulgar_flags = case when clear_flags then 0 else vulgar_flags end
  where id = target;
end $$;

create or replace function public.my_profile()
returns table (display_name text, name_set boolean, is_admin boolean, is_banned boolean)
language sql security definer set search_path = public as $$
  select display_name, name_set, is_admin, is_banned
  from public.profiles where id = auth.uid();
$$;

create or replace function public.set_my_name(new_name text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  if exists (select 1 from profiles where id = auth.uid() and is_banned) then
    raise exception 'Your account is banned'; end if;
  if char_length(trim(new_name)) < 2 or char_length(trim(new_name)) > 60 then
    raise exception 'Name must be 2-60 characters'; end if;
  update profiles set display_name = trim(new_name), name_set = true
  where id = auth.uid();
end $$;

-- Explicit permissions: no direct table access (sender ids stay hidden),
-- views and RPCs only.
revoke all on public.profiles, public.letters, public.blocks from anon, authenticated;
grant select on public.public_profiles to anon, authenticated;
grant select on public.inbox_letters, public.admin_letters to authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
grant execute on function public.send_letter(uuid, text),
  public.rate_letter(uuid, text), public.block_sender(uuid),
  public.admin_unban(uuid, boolean), public.my_profile(),
  public.set_my_name(text) to authenticated;

create or replace function public.my_sent_letters()
returns table (receiver_name text, rating text, created_at timestamptz)
language sql security definer set search_path = public as $$
  select r.display_name, l.rating, l.created_at
  from public.letters l
  join public.profiles r on r.id = l.receiver_id
  where l.sender_id = auth.uid()
  order by l.created_at desc
  limit 200;
$$;

create or replace function public.my_stats()
returns table (total_sent bigint, total_received bigint, vulgar bigint,
  unsettling bigint, poor bigint, decent bigint, warm bigint, lovely bigint, unrated bigint)
language sql security definer set search_path = public as $$
  select
    count(*) filter (where sender_id = auth.uid()),
    count(*) filter (where receiver_id = auth.uid()),
    count(*) filter (where sender_id = auth.uid() and rating = 'vulgar'),
    count(*) filter (where sender_id = auth.uid() and rating = 'unsettling'),
    count(*) filter (where sender_id = auth.uid() and rating = 'poor'),
    count(*) filter (where sender_id = auth.uid() and rating = 'decent'),
    count(*) filter (where sender_id = auth.uid() and rating = 'warm'),
    count(*) filter (where sender_id = auth.uid() and rating = 'lovely'),
    count(*) filter (where sender_id = auth.uid() and rating is null)
  from public.letters
  where sender_id = auth.uid() or receiver_id = auth.uid();
$$;

grant execute on function public.my_sent_letters(), public.my_stats() to authenticated;

-- Make yourself admin after first sign-in (replace the email):
-- update public.profiles set is_admin = true where email = 'you@iiita.ac.in';
