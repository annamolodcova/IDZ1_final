begin;

create table public.vacancies (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  company text not null check (btrim(company) <> ''),
  position text not null check (btrim(position) <> ''),
  status text not null default 'applied'
    check (status in ('applied', 'screening', 'test', 'interview', 'offer', 'rejected')),
  test_deadline date,
  next_interview_at date,
  link text check (link is null or link ~* '^https?://[^[:space:]]+$'),
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index vacancies_user_id_idx on public.vacancies (user_id, id);
alter table public.vacancies enable row level security;
revoke all on public.vacancies from public, anon, authenticated;
grant select, insert, update, delete on public.vacancies to authenticated;

create policy vacancies_select on public.vacancies for select to authenticated
  using ((select auth.uid()) = user_id);
create policy vacancies_insert on public.vacancies for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy vacancies_update on public.vacancies for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy vacancies_delete on public.vacancies for delete to authenticated
  using ((select auth.uid()) = user_id);

create function public.replace_my_vacancies(entries jsonb)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  owner_id uuid := auth.uid();
begin
  if owner_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if entries is null or jsonb_typeof(entries) <> 'array' then
    raise exception 'Expected an array';
  end if;
  if jsonb_array_length(entries) = 0 then
    raise exception 'Expected at least one vacancy';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(owner_id::text, 0));
  delete from public.vacancies where user_id = owner_id;

  insert into public.vacancies (
    user_id, company, position, status, test_deadline, next_interview_at, link, notes
  )
  select owner_id, item.company, item.position, item.status, item.test_deadline,
         item.next_interview_at, item.link, item.notes
  from jsonb_to_recordset(entries) as item(
    company text, position text, status text, test_deadline date,
    next_interview_at date, link text, notes text
  );
end;
$$;

revoke all on function public.replace_my_vacancies(jsonb) from public, anon, authenticated;
grant execute on function public.replace_my_vacancies(jsonb) to authenticated;

commit;
