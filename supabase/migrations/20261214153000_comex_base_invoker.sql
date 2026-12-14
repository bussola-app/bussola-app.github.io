-- comex_base volta a ser SECURITY INVOKER: a coluna base é dado público, liberada só para leitura
grant select (base) on public.comex_fontes to anon, authenticated;
create or replace function public.comex_base()
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$ select f.base from public.comex_fontes f where f.id = 'atual' $$;
comment on function public.comex_base() is 'Base de comex pronta, no formato do app (leitura pública).';
revoke all on function public.comex_base() from public;
grant execute on function public.comex_base() to anon, authenticated;
