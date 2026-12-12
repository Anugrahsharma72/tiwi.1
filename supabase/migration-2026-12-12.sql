-- Tiwi migration: run this ONCE in Supabase SQL Editor.
-- Use this because you already ran the previous schema.
-- Do NOT run the full schema.sql again. This only updates what changed:
-- 1) admin can read a letter's text only when flagged Vulgar
-- 2) nobody can send before setting their public name
-- 3) banned accounts cannot rate letters or change their name

drop view if exists public.admin_letters;

create view public.admin_letters as
  select l.id as letter_id, l.sender_id, s.display_name as sender_name,
         r.display_name as receiver_name, l.rating, l.created_at,
         case when l.rating = 'vulgar' then l.body end as flagged_body,
         s.is_banned as sender_banned, s.vulgar_flags as sender_vulgar_flags
  from public.letters l
  join public.profiles s on s.id = l.sender_id
  join public.profiles r on r.id = l.receiver_id
  where exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_admin);

grant select on public.admin_letters to authenticated;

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

grant execute on function public.send_letter(uuid, text),
  public.rate_letter(uuid, text), public.set_my_name(text) to authenticated;
