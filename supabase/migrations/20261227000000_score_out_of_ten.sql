-- Meals are now scored 1-10 instead of rated 1-5.
-- The old column stays and is kept in step, because an installed copy of the app can be a version
-- behind: it still reads and writes 1-5, and neither side misreads the other's numbers.

alter table public.meals add column score smallint check (score between 1 and 10);
update public.meals set score = rating * 2;
alter table public.meals alter column score set not null;

create function public.sync_meal_score() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    if new.score is null then
      new.score := new.rating * 2;
    else
      new.rating := ceil(new.score / 2.0);
    end if;
  elsif new.score is distinct from old.score then
    new.rating := ceil(new.score / 2.0);
  elsif new.rating is distinct from old.rating then
    new.score := new.rating * 2;
  end if;
  return new;
end;
$$;

create trigger meals_sync_score
  before insert or update on public.meals
  for each row execute function public.sync_meal_score();
