-- Run once in Supabase SQL Editor: admin page will show sender/receiver emails.
drop view if exists public.admin_letters;

create view public.admin_letters as
  select l.id as letter_id, l.sender_id, s.display_name as sender_name, s.email as sender_email,
         r.display_name as receiver_name, r.email as receiver_email, l.rating, l.created_at,
         case when l.rating = 'vulgar' then l.body end as flagged_body,
         s.is_banned as sender_banned, s.vulgar_flags as sender_vulgar_flags
  from public.letters l
  join public.profiles s on s.id = l.sender_id
  join public.profiles r on r.id = l.receiver_id
  where exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_admin);

grant select on public.admin_letters to authenticated;
