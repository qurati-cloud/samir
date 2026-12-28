-- the owner adds teachers and editors. A teacher has his own students; an editor changes lessons, wording, pictures and sounds; the content is one and belongs to the owner
alter table public.sm_teachers add column owner_id uuid references public.sm_teachers(id), add column role text not null default 'owner' check (role in ('owner','teacher','editor','both')),
  add constraint sm_teachers_role check ((role = 'owner') = (owner_id is null));
create index on public.sm_teachers(owner_id);
create function public.sm__root(p uuid) returns uuid language sql stable set search_path to '' as $$ select coalesce(owner_id, id) from public.sm_teachers where id = p $$;
-- names that end up inside the pages' code are letters, digits, _ and - only
create function public.sm__les(p_id text, p jsonb) returns boolean language sql immutable set search_path to '' as $$
  select coalesce(p_id ~ '^[A-Za-z0-9_-]{1,60}$' and not (p ? 's') and not (p ? 'id') and coalesce(p->>'u','u9') ~ '^[A-Za-z0-9_-]{1,60}$'
    and (jsonb_typeof(p->'sec') is distinct from 'object' or not exists(select 1 from jsonb_each(case when jsonb_typeof(p->'sec') = 'object' then p->'sec' else '{}' end) e where e.key !~ '^[A-Za-z0-9_-]{1,60}$' or e.value ? 'id')), false) $$;
do $$ declare a text; b text; r record; begin
  for r in select * from (values
    ('sm__lib(uuid)', 'teacher_id = p', 'teacher_id = public.sm__root(p)'),
    ('sm_voices(text,text,text[])', 'teacher_id = tid', 'teacher_id = public.sm__root(tid)'),
    ('sm_imgs(text,text,text[])', 'teacher_id = i and', 'teacher_id = public.sm__root(i) and'),
    ('sm_pub()', 'where l.id = ''_site''', 'where l.id = ''_site'' and t.owner_id is null'),
    ('sm_t(text)', '''email'',t.email)', '''email'',t.email,''role'',t.role)'),
    ('sm_t(text)', '''students'',', '''staff'', case when t.role = ''owner'' then coalesce((select jsonb_agg(jsonb_build_object(''id'',q.id,''name'',q.name,''email'',q.email,''role'',q.role,''on'',q.pass_hash is not null,''n'',(select count(*) from public.sm_students z where z.teacher_id = q.id)) order by q.created_at) from public.sm_teachers q where q.owner_id = t.id),''[]'') end, ''students'','),
    ('sm_img_save(text,text,text)', 'begin', 'begin if (select role from public.sm_teachers where id = i) = ''teacher'' then raise exception ''role''; end if; i := public.sm__root(i);'),
    ('sm_do(text,text,jsonb)', 'if p_op = ''student'' then', 'if p_op in (''lesson'',''lesson_del'',''voice'',''voice_del'') then if t.role = ''teacher'' then raise exception ''role''; end if; t.id := public.sm__root(t.id); end if;
  if p_op = ''student'' and t.role = ''editor'' then raise exception ''role''; end if;
  if p_op = ''lesson'' and not public.sm__les(p->>''id'', p->''data'') then raise exception ''bad''; end if;
  if p_op = ''student'' then')) v(f,x,y) loop
    a := pg_get_functiondef(('public.'||r.f)::regprocedure); b := case when r.x = 'begin' then regexp_replace(a, 'begin', r.y) else replace(a, r.x, r.y) end;
    if a = b then raise exception 'patch %', r.f; end if; execute b; end loop; end $$;
create function public.sm_staff(p_token text, p_op text, p jsonb) returns jsonb language plpgsql security definer set search_path to '' as $$
declare t public.sm_teachers := public.sm__t(p_token); i uuid; k text; begin
  if t.role <> 'owner' then raise exception 'role'; end if;
  if p_op in ('add','role') and coalesce(p->>'role','') not in ('teacher','editor','both') then raise exception 'bad'; end if;
  if p_op = 'add' then
    if length(trim(coalesce(p->>'name',''))) not between 1 and 80 then raise exception 'name'; end if;
    if (select count(*) from public.sm_teachers where owner_id = t.id) >= 50 then raise exception 'many'; end if;
    insert into public.sm_teachers(name,email,owner_id,role) values (trim(p->>'name'), left(trim(coalesce(p->>'email','')),200), t.id, p->>'role') returning id into i;
  else select id into i from public.sm_teachers where id = (p->>'id')::uuid and owner_id = t.id for update; if i is null then raise exception 'gone'; end if; end if;
  if p_op in ('add','link') then k := encode(extensions.gen_random_bytes(24),'hex');
    update public.sm_teachers set setup_hash = public.sm__h(k), setup_until = now() + interval '7 days' where id = i; return jsonb_build_object('code',k);
  elsif p_op = 'role' then update public.sm_teachers set role = p->>'role' where id = i;
    if p->>'role' = 'editor' then update public.sm_students set teacher_id = t.id where teacher_id = i; end if;
  elsif p_op = 'del' then update public.sm_students set teacher_id = t.id where teacher_id = i; delete from public.sm_teachers where id = i;
  else raise exception 'bad'; end if; return 'true'; end $$;
revoke all on function public.sm__root(uuid), public.sm__les(text,jsonb), public.sm_staff(text,text,jsonb) from public, anon, authenticated;
grant execute on function public.sm_staff(text,text,jsonb) to anon, authenticated;
