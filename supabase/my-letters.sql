-- Run once in Supabase SQL Editor: adds the private "My letters" data.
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
