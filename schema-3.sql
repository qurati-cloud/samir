-- the teacher may choose the student's link himself; it opens the student's page, so a short or plain word is refused
create function public.sm_code_set(p_token text, p_id uuid, p_code text) returns text language plpgsql security definer set search_path to '' as $$
declare i uuid := public.sm__own((public.sm__t(p_token)).id, p_id); c text := upper(regexp_replace(coalesce(p_code,''),'[^A-Za-z0-9]','','g')); begin
  if length(c) not between 8 and 40 or c !~ '[A-Z]' or c !~ '[0-9]' then raise exception 'weak'; end if;
  if exists(select 1 from public.sm_students where code = c and id <> i) then raise exception 'taken'; end if;
  update public.sm_students set code = c where id = i; return c; end $$;
revoke all on function public.sm_code_set(text,uuid,text) from public, anon, authenticated;
grant execute on function public.sm_code_set(text,uuid,text) to anon, authenticated;
