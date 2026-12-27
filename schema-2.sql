-- the look of the app, its pictures, and the student's own photo
alter table public.sm_students add column pic text;
create table public.sm_img(teacher_id uuid not null references public.sm_teachers(id) on delete cascade, key text not null, data text not null, v bigint not null default (extract(epoch from now())*1000)::bigint, primary key(teacher_id, key));
alter table public.sm_img enable row level security; revoke all on public.sm_img from anon, authenticated;
create function public.sm__pic(p text) returns boolean language sql immutable set search_path to '' as $$ select coalesce(p ~ '^data:image/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$' and length(p) <= 400000, false) $$;
create or replace function public.sm__lib(p uuid) returns jsonb language sql stable set search_path to '' as $$
  select jsonb_build_object('lessons', coalesce((select jsonb_object_agg(id, data) from public.sm_lessons where teacher_id = p),'{}'),
    'voice', coalesce((select jsonb_agg(key) from public.sm_voice where teacher_id = p),'[]'),
    'imgs', coalesce((select jsonb_object_agg(key, v) from public.sm_img where teacher_id = p),'{}')) $$;
create or replace function public.sm_t(p_token text) returns jsonb language plpgsql security definer set search_path to '' as $$
declare t public.sm_teachers := public.sm__t(p_token); ids uuid[]; begin
  select coalesce(array_agg(id),'{}') into ids from public.sm_students where teacher_id = t.id;
  return public.sm__work(ids) || public.sm__lib(t.id) || jsonb_build_object('me', jsonb_build_object('name',t.name,'email',t.email),
   'students', coalesce((select jsonb_agg(jsonb_build_object('id',id,'name',name,'email',email,'code',code,'seen',last_seen,'pic',pic) order by created_at) from public.sm_students where teacher_id = t.id),'[]')); end $$;
create or replace function public.sm_s(p_code text) returns jsonb language plpgsql security definer set search_path to '' as $$
declare s public.sm_students := public.sm__s(p_code); t public.sm_teachers; begin
  update public.sm_students set last_seen = now() where id = s.id; select * into t from public.sm_teachers where id = s.teacher_id;
  return public.sm__work(array[s.id]) || public.sm__lib(t.id) || jsonb_build_object('me', jsonb_build_object('name',s.name,'pic',s.pic), 'teacher', jsonb_build_object('name',t.name,'email',t.email)); end $$;
create function public.sm_pic(p_token text, p_code text, p_id uuid, p_data text) returns boolean language plpgsql security definer set search_path to '' as $$
declare i uuid; begin
  if p_token is not null then i := public.sm__own((public.sm__t(p_token)).id, p_id); else i := (public.sm__s(p_code)).id; end if;
  if p_data is not null and not public.sm__pic(p_data) then raise exception 'file'; end if;
  update public.sm_students set pic = p_data where id = i; return true; end $$;
create function public.sm_img_save(p_token text, p_key text, p_data text) returns boolean language plpgsql security definer set search_path to '' as $$
declare i uuid := (public.sm__t(p_token)).id; begin
  if p_data is null then delete from public.sm_img where teacher_id = i and key = p_key; return true; end if;
  if coalesce(length(p_key),0) not between 1 and 60 or not public.sm__pic(p_data) then raise exception 'file'; end if;
  if (select count(*) from public.sm_img where teacher_id = i and key <> p_key) >= 80 then raise exception 'full'; end if;
  insert into public.sm_img(teacher_id,key,data) values (i,p_key,p_data) on conflict (teacher_id,key) do update set data = excluded.data, v = excluded.v; return true; end $$;
create function public.sm_imgs(p_token text, p_code text, p_keys text[]) returns jsonb language plpgsql security definer set search_path to '' as $$
declare i uuid; begin
  if p_token is not null then i := (public.sm__t(p_token)).id; else i := (public.sm__s(p_code)).teacher_id; end if;
  return (select coalesce(jsonb_object_agg(key,data),'{}') from public.sm_img where teacher_id = i and key = any(p_keys)); end $$;
-- the entry page before sign-in: only the wording and colours, nothing about people
create function public.sm_pub() returns jsonb language sql stable security definer set search_path to '' as $$
  select coalesce((select l.data from public.sm_lessons l join public.sm_teachers t on t.id = l.teacher_id where l.id = '_site' order by t.created_at limit 1),'{}') $$;
do $$ declare f record; begin for f in select p.oid::regprocedure as sig, p.proname as n from pg_catalog.pg_proc p join pg_catalog.pg_namespace s on s.oid = p.pronamespace where s.nspname = 'public' and p.proname in ('sm__pic','sm_pic','sm_img_save','sm_imgs','sm_pub') loop
  execute format('revoke all on function %s from public, anon, authenticated', f.sig);
  if f.n <> 'sm__pic' then execute format('grant execute on function %s to anon, authenticated', f.sig); end if; end loop; end $$;
