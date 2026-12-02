-- 2026-12-02 시온님 "다꾸키즈 체험단 취소버튼": 신청한 기기의 열쇠(tok)로, 아직 선정 전(applied)인 신청만 지움 → 다시 신청 가능
create or replace function public.exp_cancel(p_tok text)
returns text language plpgsql security definer set search_path = public as $$
declare s text;
begin
  if p_tok !~ '^[0-9a-f]{32}$' then return 'bad'; end if;
  select status into s from public.exp_apps where tok = p_tok;
  if s is null then return 'none'; end if;
  if s <> 'applied' then return 'locked'; end if;
  delete from public.exp_apps where tok = p_tok and status = 'applied';
  return 'ok';
end $$;
grant execute on function public.exp_cancel(text) to anon, authenticated;
select true;
