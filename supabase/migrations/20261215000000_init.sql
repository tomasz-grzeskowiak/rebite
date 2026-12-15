-- ReBite initial schema: one table of meals and a private bucket for meal photos.
-- Every row and every photo belongs to exactly one user; Row Level Security
-- makes sure nobody else can read or change it.

create type public.verdict as enum ('another', 'maybe', 'never');

create table public.meals (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name        text not null check (char_length(name) between 1 and 120),
  restaurant  text not null check (char_length(restaurant) between 1 and 120),
  platform    text check (char_length(platform) <= 40),
  ordered_on  date not null default current_date,
  rating      smallint not null check (rating between 1 and 5),
  verdict     public.verdict not null,
  notes       text not null default '' check (char_length(notes) <= 2000),
  price       numeric(10, 2) check (price >= 0),
  photo_path  text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index meals_user_ordered_idx on public.meals (user_id, ordered_on desc, created_at desc);

create function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger meals_touch_updated_at
  before update on public.meals
  for each row execute function public.touch_updated_at();

alter table public.meals enable row level security;

-- Explicit, so it works whether or not the project exposes new tables to the API by default.
-- Row Level Security below still limits every user to their own rows.
grant usage on schema public to authenticated;
grant usage on type public.verdict to authenticated;
grant select, insert, update, delete on public.meals to authenticated;
revoke all on public.meals from anon;

create policy "Users read their own meals" on public.meals
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Users add their own meals" on public.meals
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Users change their own meals" on public.meals
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Users delete their own meals" on public.meals
  for delete to authenticated using ((select auth.uid()) = user_id);

-- Photos live at meal-photos/<user id>/<meal id>.jpg and are served through signed URLs.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('meal-photos', 'meal-photos', false, 5242880, array['image/jpeg', 'image/png', 'image/webp']);

create policy "Users read their own photos" on storage.objects
  for select to authenticated
  using (bucket_id = 'meal-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Users upload their own photos" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'meal-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Users replace their own photos" on storage.objects
  for update to authenticated
  using (bucket_id = 'meal-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Users delete their own photos" on storage.objects
  for delete to authenticated
  using (bucket_id = 'meal-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
