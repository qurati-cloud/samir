-- the grade the teacher gives when he finishes a piece of work: 1 excellent, 2 very good, 3 good, 4 fair; none is allowed
alter table public.sm_subs add column grade smallint check (grade between 1 and 4);
do $$ declare a text; b text; begin
  a := pg_get_functiondef('public.sm__work(uuid[])'::regprocedure); b := replace(a, '''fb'',b.fb,', '''fb'',b.fb,''g'',b.grade,'); if a = b then raise exception 'work'; end if; execute b;
  a := pg_get_functiondef('public.sm_do(text,text,jsonb)'::regprocedure); b := replace(a, 'reviewed_at = now(),', 'reviewed_at = now(), grade = case when p->>''st'' = ''ok'' then nullif(p->>''g'','''')::smallint end,'); if a = b then raise exception 'do'; end if; execute b;
end $$;
