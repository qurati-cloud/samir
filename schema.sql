-- سمير (Samir): Arabic reading and writing homework. Tables are closed to the browser; everything goes through the functions.
create table public.sm_teachers(id uuid primary key default gen_random_uuid(), name text not null default '', email text not null default '', email_norm text unique,
  pass_hash text, setup_hash text, setup_until timestamptz, fails int not null default 0, locked_until timestamptz, created_at timestamptz not null default now());
create table public.sm_sess(token_hash text primary key, teacher_id uuid not null references public.sm_teachers(id) on delete cascade, created_at timestamptz not null default now());
create index on public.sm_sess(teacher_id);
create table public.sm_students(id uuid primary key default gen_random_uuid(), teacher_id uuid not null references public.sm_teachers(id) on delete cascade,
  name text not null, email text not null default '', code text not null unique, last_seen timestamptz, created_at timestamptz not null default now());
create index on public.sm_students(teacher_id);
create table public.sm_hw(id uuid primary key default gen_random_uuid(), student_id uuid not null references public.sm_students(id) on delete cascade,
  lesson text not null, note text not null default '', due date, done boolean not null default false, created_at timestamptz not null default now());
create index on public.sm_hw(student_id);
create table public.sm_subs(id uuid primary key, student_id uuid not null references public.sm_students(id) on delete cascade, lesson text not null,
  msg text not null default '', st text not null default 'new' check (st in ('new','ok','redo')), fb text not null default '', tags text[] not null default '{}',
  created_at timestamptz not null default now(), reviewed_at timestamptz);
create index on public.sm_subs(student_id);
create table public.sm_files(id uuid primary key default gen_random_uuid(), sub_id uuid not null references public.sm_subs(id) on delete cascade,
  k text not null check (k in ('img','aud','fb')), n int not null default 0, data text not null, marks jsonb not null default '[]');
create index on public.sm_files(sub_id);
create table public.sm_voice(teacher_id uuid not null references public.sm_teachers(id) on delete cascade, key text not null, data text not null, primary key(teacher_id, key));
create table public.sm_lessons(teacher_id uuid not null references public.sm_teachers(id) on delete cascade, id text not null, data jsonb not null, primary key(teacher_id, id));
do $$ declare t text; begin foreach t in array array['sm_teachers','sm_sess','sm_students','sm_hw','sm_subs','sm_files','sm_voice','sm_lessons'] loop
  execute format('alter table public.%I enable row level security', t); execute format('revoke all on public.%I from anon, authenticated', t); end loop; end $$;

-- helpers (not callable from the browser)
create function public.sm__h(p text) returns text language sql immutable set search_path to '' as $$ select encode(extensions.digest(coalesce(p,''),'sha256'),'hex') $$;
create function public.sm__token(p uuid) returns text language plpgsql volatile set search_path to '' as $$
declare k text := encode(extensions.gen_random_bytes(24),'hex'); begin insert into public.sm_sess(token_hash, teacher_id) values (public.sm__h(k), p); return k; end $$;
create function public.sm__t(p text) returns public.sm_teachers language plpgsql stable set search_path to '' as $$
declare t public.sm_teachers; begin select x.* into t from public.sm_sess s join public.sm_teachers x on x.id = s.teacher_id where s.token_hash = public.sm__h(p);
  if t.id is null then raise exception 'denied'; end if; return t; end $$;
create function public.sm__s(p text) returns public.sm_students language plpgsql stable set search_path to '' as $$
declare s public.sm_students; begin select * into s from public.sm_students where code = upper(regexp_replace(coalesce(p,''),'[^A-Za-z0-9]','','g'));
  if s.id is null then raise exception 'code'; end if; return s; end $$;
create function public.sm__own(p_t uuid, p_s uuid) returns uuid language plpgsql stable set search_path to '' as $$
begin if not exists(select 1 from public.sm_students where id = p_s and teacher_id = p_t) then raise exception 'denied'; end if; return p_s; end $$;
create function public.sm__code() returns text language plpgsql volatile set search_path to '' as $$
declare a text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; b bytea; r text; begin
  loop b := extensions.gen_random_bytes(12); r := ''; for i in 0..11 loop r := r || substr(a, 1 + get_byte(b,i) % 31, 1); end loop;
    exit when not exists(select 1 from public.sm_students where code = r); end loop; return r; end $$;
create function public.sm__aud(p text) returns boolean language sql immutable set search_path to '' as
$$ select p ~ '^data:audio/[a-zA-Z0-9.;=+-]{2,60};base64,[A-Za-z0-9+/=]+$' and length(p) <= 2000000 $$;
create function public.sm__work(p_ids uuid[]) returns jsonb language sql stable set search_path to '' as $$
  select jsonb_build_object(
   'hw', coalesce((select jsonb_agg(jsonb_build_object('id',id,'s',student_id,'l',lesson,'note',note,'due',due,'done',done,'at',created_at) order by created_at desc) from public.sm_hw where student_id = any(p_ids)),'[]'),
   'subs', coalesce((select jsonb_agg(jsonb_build_object('id',b.id,'s',b.student_id,'l',b.lesson,'msg',b.msg,'st',b.st,'fb',b.fb,'tags',b.tags,'at',b.created_at,'rev',b.reviewed_at,
      'files',(select coalesce(jsonb_agg(jsonb_build_object('id',f.id,'k',f.k) order by f.k, f.n),'[]') from public.sm_files f where f.sub_id = b.id)) order by b.created_at desc)
      from public.sm_subs b where b.student_id = any(p_ids)),'[]')) $$;
create function public.sm__lib(p uuid) returns jsonb language sql stable set search_path to '' as $$
  select jsonb_build_object('lessons', coalesce((select jsonb_object_agg(id, data) from public.sm_lessons where teacher_id = p),'{}'),
    'voice', coalesce((select jsonb_agg(key) from public.sm_voice where teacher_id = p),'[]')) $$;

-- the teacher signs in; the account itself is opened with a one-time setup link
create function public.sm_setup(p_code text, p_name text, p_email text, p_pass text) returns text language plpgsql security definer set search_path to '' as $$
declare t uuid; m text := lower(trim(coalesce(p_email,''))); begin
  if length(trim(coalesce(p_name,''))) not between 1 and 80 then raise exception 'name'; end if;
  if m !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or length(m) > 200 then raise exception 'email'; end if;
  if length(coalesce(p_pass,'')) not between 8 and 72 then raise exception 'short'; end if;
  select id into t from public.sm_teachers where setup_hash = public.sm__h(p_code) and setup_until > now() for update;
  if t is null then raise exception 'used'; end if;
  if exists(select 1 from public.sm_teachers where email_norm = m and id <> t) then raise exception 'email'; end if;
  update public.sm_teachers set name = trim(p_name), email = trim(p_email), email_norm = m, pass_hash = extensions.crypt(p_pass, extensions.gen_salt('bf')), setup_hash = null, setup_until = null, fails = 0, locked_until = null where id = t;
  delete from public.sm_sess where teacher_id = t;
  return public.sm__token(t); end $$;
create function public.sm_login(p_email text, p_pass text) returns jsonb language plpgsql security definer set search_path to '' as $$
declare t public.sm_teachers; begin
  select * into t from public.sm_teachers where email_norm = lower(trim(coalesce(p_email,''))) for update;
  if t.id is null or t.pass_hash is null then return '{"err":"wrong"}'; end if;
  if t.locked_until > now() then return '{"err":"wait"}'; end if;
  if t.pass_hash <> extensions.crypt(coalesce(p_pass,''), t.pass_hash) then
    update public.sm_teachers set fails = case when fails >= 7 then 0 else fails + 1 end, locked_until = case when fails >= 7 then now() + interval '10 minutes' end where id = t.id;
    return '{"err":"wrong"}'; end if;
  update public.sm_teachers set fails = 0, locked_until = null where id = t.id;
  return jsonb_build_object('token', public.sm__token(t.id)); end $$;
create function public.sm_logout(p_token text) returns void language sql security definer set search_path to '' as $$ delete from public.sm_sess where token_hash = public.sm__h(p_token) $$;

create function public.sm_t(p_token text) returns jsonb language plpgsql security definer set search_path to '' as $$
declare t public.sm_teachers := public.sm__t(p_token); ids uuid[]; begin
  select coalesce(array_agg(id),'{}') into ids from public.sm_students where teacher_id = t.id;
  return public.sm__work(ids) || public.sm__lib(t.id) || jsonb_build_object('me', jsonb_build_object('name',t.name,'email',t.email),
   'students', coalesce((select jsonb_agg(jsonb_build_object('id',id,'name',name,'email',email,'code',code,'seen',last_seen) order by created_at) from public.sm_students where teacher_id = t.id),'[]')); end $$;

create function public.sm_do(p_token text, p_op text, p jsonb) returns jsonb language plpgsql security definer set search_path to '' as $$
declare t public.sm_teachers := public.sm__t(p_token); i uuid; s uuid; x jsonb; begin
  if p_op = 'student' then
    if length(trim(coalesce(p->>'name',''))) not between 1 and 80 then raise exception 'name'; end if;
    if p->>'id' is null then
      if (select count(*) from public.sm_students where teacher_id = t.id) >= 200 then raise exception 'many'; end if;
      insert into public.sm_students(teacher_id,name,email,code) values (t.id, trim(p->>'name'), left(trim(coalesce(p->>'email','')),200), public.sm__code()) returning id into i;
    else i := public.sm__own(t.id,(p->>'id')::uuid); update public.sm_students set name = trim(p->>'name'), email = left(trim(coalesce(p->>'email','')),200) where id = i; end if;
    return to_jsonb(i);
  elsif p_op = 'student_code' then i := public.sm__own(t.id,(p->>'id')::uuid); update public.sm_students set code = public.sm__code() where id = i;
  elsif p_op = 'student_del' then delete from public.sm_students where id = public.sm__own(t.id,(p->>'id')::uuid);
  elsif p_op = 'hw' then s := public.sm__own(t.id,(p->>'s')::uuid);
    if coalesce(length(p->>'l'),0) not between 1 and 60 then raise exception 'bad'; end if;
    insert into public.sm_hw(student_id,lesson,note,due) values (s, p->>'l', left(coalesce(p->>'note',''),1000), nullif(p->>'due','')::date);
  elsif p_op = 'hw_del' then delete from public.sm_hw h using public.sm_students q where h.id = (p->>'id')::uuid and q.id = h.student_id and q.teacher_id = t.id;
  elsif p_op = 'review' then
    select b.id, b.student_id into i, s from public.sm_subs b join public.sm_students q on q.id = b.student_id where b.id = (p->>'id')::uuid and q.teacher_id = t.id;
    if i is null then raise exception 'denied'; end if;
    update public.sm_subs set st = p->>'st', fb = left(coalesce(p->>'fb',''),3000), reviewed_at = now(),
      tags = (select coalesce(array_agg(left(v,40)),'{}') from (select v from jsonb_array_elements_text(coalesce(p->'tags','[]')) v limit 20) q) where id = i;
    for x in select * from jsonb_array_elements(coalesce(p->'marks','[]')) loop
      if length((x->'m')::text) > 300000 then raise exception 'big'; end if;
      update public.sm_files set marks = x->'m' where id = (x->>'id')::uuid and sub_id = i and k = 'img'; end loop;
    if p ? 'voice' then delete from public.sm_files where sub_id = i and k = 'fb';
      if p->>'voice' is not null then if not public.sm__aud(p->>'voice') then raise exception 'file'; end if; insert into public.sm_files(sub_id,k,data) values (i,'fb',p->>'voice'); end if; end if;
    update public.sm_hw set done = (p->>'st' = 'ok') where student_id = s and lesson = (select lesson from public.sm_subs where id = i)
      and created_at <= (select created_at from public.sm_subs where id = i);
  elsif p_op = 'sub_del' then delete from public.sm_subs b using public.sm_students q where b.id = (p->>'id')::uuid and q.id = b.student_id and q.teacher_id = t.id;
  elsif p_op = 'lesson' then
    if coalesce(length(p->>'id'),0) not between 1 and 60 or jsonb_typeof(p->'data') <> 'object' or length((p->'data')::text) > 60000 then raise exception 'bad'; end if;
    if (select count(*) from public.sm_lessons where teacher_id = t.id) >= 500 then raise exception 'many'; end if;
    insert into public.sm_lessons values (t.id, p->>'id', p->'data') on conflict (teacher_id,id) do update set data = excluded.data;
  elsif p_op = 'lesson_del' then delete from public.sm_lessons where teacher_id = t.id and id = p->>'id';
  elsif p_op = 'voice' then
    if coalesce(length(p->>'key'),0) not between 1 and 600 or not coalesce(public.sm__aud(p->>'data'),false) then raise exception 'file'; end if;
    if (select coalesce(sum(length(data)),0) from public.sm_voice where teacher_id = t.id) > 60000000 then raise exception 'full'; end if;
    insert into public.sm_voice values (t.id, p->>'key', p->>'data') on conflict (teacher_id,key) do update set data = excluded.data;
  elsif p_op = 'voice_del' then delete from public.sm_voice where teacher_id = t.id and key = p->>'key';
  elsif p_op = 'pass' then
    if length(coalesce(p->>'new','')) not between 8 and 72 then raise exception 'short'; end if;
    if t.pass_hash <> extensions.crypt(coalesce(p->>'old',''), t.pass_hash) then raise exception 'wrong'; end if;
    update public.sm_teachers set pass_hash = extensions.crypt(p->>'new', extensions.gen_salt('bf')) where id = t.id;
    delete from public.sm_sess where teacher_id = t.id and token_hash <> public.sm__h(p_token);
  else raise exception 'bad'; end if; return 'true'; end $$;

-- the student, by the private code in his link
create function public.sm_s(p_code text) returns jsonb language plpgsql security definer set search_path to '' as $$
declare s public.sm_students := public.sm__s(p_code); t public.sm_teachers; begin
  update public.sm_students set last_seen = now() where id = s.id; select * into t from public.sm_teachers where id = s.teacher_id;
  return public.sm__work(array[s.id]) || public.sm__lib(t.id) || jsonb_build_object('me', jsonb_build_object('name',s.name), 'teacher', jsonb_build_object('name',t.name,'email',t.email)); end $$;
create function public.sm_send(p_code text, p_id uuid, p_lesson text, p_msg text, p_files jsonb) returns boolean language plpgsql security definer set search_path to '' as $$
declare s public.sm_students := public.sm__s(p_code); f jsonb; n int := 0; begin
  if exists(select 1 from public.sm_subs where id = p_id and student_id = s.id) then return true; end if;  -- the same sending repeated after a cut
  if coalesce(length(p_lesson),0) not between 1 and 60 or jsonb_typeof(p_files) <> 'array' or jsonb_array_length(p_files) > 6 then raise exception 'bad'; end if;
  if jsonb_array_length(p_files) = 0 and trim(coalesce(p_msg,'')) = '' then raise exception 'empty'; end if;
  if (select count(*) from public.sm_subs where student_id = s.id and created_at > now() - interval '1 day') >= 40 then raise exception 'many'; end if;
  -- old corrected photos make room for new ones; the result and the notes stay
  delete from public.sm_files x using public.sm_subs b where b.id = x.sub_id and b.reviewed_at < now() - interval '120 days';
  if (select coalesce(sum(length(data)),0) from public.sm_files) > 200000000 then raise exception 'full'; end if;
  insert into public.sm_subs(id,student_id,lesson,msg) values (p_id, s.id, p_lesson, left(trim(coalesce(p_msg,'')),4000));
  for f in select * from jsonb_array_elements(p_files) loop n := n + 1;
    if f->>'k' = 'img' then if not coalesce(f->>'d' ~ '^data:image/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$' and length(f->>'d') <= 1500000, false) then raise exception 'file'; end if;
    elsif f->>'k' = 'aud' then if not coalesce(public.sm__aud(f->>'d'),false) then raise exception 'file'; end if;
    else raise exception 'file'; end if;
    insert into public.sm_files(sub_id,k,n,data) values (p_id, f->>'k', n, f->>'d'); end loop;
  return true; end $$;

-- photos and sounds, only for the teacher or the student they belong to
create function public.sm_file(p_token text, p_code text, p_id uuid) returns jsonb language plpgsql security definer set search_path to '' as $$
declare r jsonb; tid uuid; sid uuid; begin
  if p_token is not null then tid := (public.sm__t(p_token)).id; else sid := (public.sm__s(p_code)).id; end if;
  select jsonb_build_object('d',f.data,'m',f.marks) into r from public.sm_files f join public.sm_subs b on b.id = f.sub_id join public.sm_students q on q.id = b.student_id
    where f.id = p_id and (q.teacher_id = tid or q.id = sid);
  if r is null then raise exception 'denied'; end if; return r; end $$;
create function public.sm_voices(p_token text, p_code text, p_keys text[]) returns jsonb language plpgsql security definer set search_path to '' as $$
declare tid uuid; begin
  if p_token is not null then tid := (public.sm__t(p_token)).id; else tid := (public.sm__s(p_code)).teacher_id; end if;
  return (select coalesce(jsonb_object_agg(key,data),'{}') from public.sm_voice where teacher_id = tid and key = any(p_keys)); end $$;

do $$ declare f record; begin for f in select p.oid::regprocedure as sig, p.proname as n from pg_catalog.pg_proc p join pg_catalog.pg_namespace s on s.oid = p.pronamespace where s.nspname = 'public' and p.proname like 'sm\_%' loop
  execute format('revoke all on function %s from public, anon, authenticated', f.sig);
  if f.n not like 'sm\_\_%' then execute format('grant execute on function %s to anon, authenticated', f.sig); end if; end loop; end $$;
